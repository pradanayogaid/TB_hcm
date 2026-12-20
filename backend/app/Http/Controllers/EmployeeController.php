<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Position;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EmployeeController extends Controller
{
    private const RELATIONS = ['position.department.division', 'manager:id,name'];

    public function index(Request $request)
    {
        $employees = Employee::with(self::RELATIONS)->orderBy('code')->get();

        // gaji & rekening hanya untuk admin/HRD
        if ($this->canManage($request)) {
            $employees->each->makeVisible(['base_salary', 'employer_contribution', 'bank_account']);
        } else {
            $employees->each->makeHidden(['phone', 'birth_date']);
        }

        return $employees;
    }

    public function show(Request $request, Employee $employee)
    {
        return $this->detail($request, $employee);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $password = $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ])['password'];

        $employee = DB::transaction(function () use ($data, $password) {
            $last = Employee::pluck('code')->map(fn ($c) => (int) substr($c, 4))->max() ?? 0;

            $user = new User([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $password,
            ]);
            $user->forceFill(['role' => 'karyawan'])->save();

            return Employee::create($data + [
                'code' => sprintf('EMP-%03d', $last + 1),
                'user_id' => $user->id,
            ]);
        });

        return response()->json($this->detail($request, $employee), 201);
    }

    public function update(Request $request, Employee $employee)
    {
        $password = $request->validate([
            'password' => ['nullable', 'string', 'min:8'],
        ])['password'] ?? null;

        $oldPosition = $employee->position;
        $employee->update($this->validated($request, $employee));
        if ($employee->wasChanged('position_id')) {
            $new = $employee->load('position.department')->position;
            \App\Models\EmployeeHistory::create([
                'employee_id' => $employee->id, 'date' => now()->toDateString(), 'type' => 'Mutasi',
                'position_name' => $new->title, 'department_name' => $new->department->name,
                'note' => 'Dari jabatan '.$oldPosition->title,
            ]);
        }
        // Sinkronkan data akun dan ubah password hanya jika HRD mengisinya.
        $user = $employee->user;
        if ($user) {
            $user->forceFill([
                'name' => $employee->name,
                'email' => $employee->email,
            ]);
            if ($password !== null && $password !== '') {
                $user->password = $password;
            }
            $user->save();
        }
        $employee->unsetRelation('user');

        return $this->detail($request, $employee);
    }

    public function positions()
    {
        return Position::with('department.division')->where('status', 'Aktif')->orderBy('title')->get();
    }

    private function canManage(Request $request): bool
    {
        return in_array($request->user()->role, ['admin', 'hrd'], true);
    }

    private function detail(Request $request, Employee $employee): Employee
    {
        $employee->load(self::RELATIONS);

        if ($this->canManage($request)) {
            $employee->makeVisible(['base_salary', 'employer_contribution', 'npwp', 'bpjs_number', 'bank_account']);
        } else {
            $employee->makeHidden(['phone', 'birth_date']);
        }

        return $employee;
    }

    private function validated(Request $request, ?Employee $employee = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('employees')->ignore($employee), Rule::unique('users')->ignore($employee?->user_id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'gender' => ['nullable', Rule::in(['Laki-laki', 'Perempuan'])],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'join_date' => ['required', 'date'],
            'employment_type' => ['required', Rule::in(['Tetap', 'Kontrak', 'Magang'])],
            'contract_end' => ['nullable', 'required_unless:employment_type,Tetap', 'date', 'after:join_date'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti Panjang', 'Nonaktif'])],
            'work_location' => ['nullable', 'string', 'max:255'],
            'payroll_scheme' => ['nullable', Rule::in(['Kontrak 1 Tahun', 'Kontrak 3 Bulan'])],
            'payroll_category' => ['nullable', Rule::in(['KKB', 'TB'])],
            'payroll_location' => ['nullable', Rule::in(['WS', 'LK'])],
            'payroll_kkb_daily_rate' => ['nullable', 'numeric', 'min:0', 'max:9999999999', 'decimal:0,2'],
            'payroll_tb_daily_rate' => ['nullable', 'numeric', 'min:0', 'max:9999999999', 'decimal:0,2'],
            'position_id' => ['required', 'integer', 'exists:positions,id'],
            'manager_id' => ['nullable', 'integer', 'exists:employees,id'],
            'base_salary' => ['required', 'integer', 'min:0'],
            'employer_contribution' => ['sometimes', 'integer', 'min:0'],
            'npwp' => ['nullable', 'string', 'max:50'],
            'bpjs_number' => ['nullable', 'string', 'max:50'],
            'bank_account' => ['nullable', 'string', 'max:100'],
        ], [
            'email.unique' => 'Email sudah dipakai karyawan lain.',
            'contract_end.required_unless' => 'Tanggal akhir kontrak wajib untuk Kontrak/Magang.',
            'contract_end.after' => 'Akhir kontrak harus setelah tanggal bergabung.',
            'birth_date.before' => 'Tanggal lahir tidak valid.',
        ]);

        if ($data['employment_type'] === 'Tetap') {
            $data['contract_end'] = null;
        }

        if ($employee) {
            $this->preventManagerLoop($employee, $data['manager_id'] ?? null);
        }

        return $data;
    }

    // atasan tidak boleh diri sendiri atau bawahannya (langsung/tidak langsung)
    private function preventManagerLoop(Employee $employee, ?int $managerId): void
    {
        $seen = [];

        while ($managerId && ! in_array($managerId, $seen)) {
            if ($managerId === $employee->id) {
                throw ValidationException::withMessages([
                    'manager_id' => 'Atasan tidak boleh diri sendiri atau bawahannya.',
                ]);
            }
            $seen[] = $managerId;
            $managerId = Employee::whereKey($managerId)->value('manager_id');
        }
    }
}
