<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Position;
use App\Models\User;
use App\Support\SpreadsheetReader;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EmployeeController extends Controller
{
    private const RELATIONS = ['position.department.division', 'manager:id,name'];

    // Kolom informasi tambahan dari DATA KARYAWAN.xlsx (tidak divalidasi seperti field inti).
    private const PROFILE_FIELDS = ['company', 'ptkp', 'nik', 'birth_place', 'address', 'education', 'major', 'blood_type', 'disc_character', 'note', 'coretax'];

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
        // Form Tambah Karyawan hanya mengisi kolom Excel; nilai lain pakai default aman.
        $data['status'] ??= 'Aktif';
        $data['base_salary'] ??= 0;
        $password = $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ])['password'];

        $employee = $this->createEmployee($data, $password);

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

    // Import karyawan dari .xlsx/.xls/.csv (maks 5 MB). Per baris: sukses dibuat, gagal dilaporkan apa adanya.
    public function import(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'max:5120'],
        ]);
        $ext = strtolower($request->file('file')->getClientOriginalExtension());
        if (! in_array($ext, ['xlsx', 'xls', 'csv'], true)) {
            throw ValidationException::withMessages(['file' => 'Format file harus .xlsx, .xls, atau .csv.']);
        }

        try {
            $rows = SpreadsheetReader::toRows($request->file('file'), [
                'name' => ['nama', 'namalengkap', 'name', 'full_name'],
                'email' => ['email', 'emailkaryawan'],
                'password' => ['password', 'kata sandi'],
                'phone' => ['phone', 'telepon', 'notelp', 'nohp', 'nomortelepon'],
                'gender' => ['gender', 'jeniskelamin', 'kelamin'],
                'birth_date' => ['birth_date', 'tanggallahir', 'lahir', 'tangallahirddmmyyyy'],
                'join_date' => ['join_date', 'tanggalbergabung', 'bergabung', 'tanggalbergabungddmmyyyy'],
                'employment_type' => ['employment_type', 'tipekontrak', 'jeniskontrak', 'statuskontrak', 'jeniskaryawan'],
                'contract_end' => ['contract_end', 'akhirkontrak', 'tanggalakhirkontrak', 'tanggalberakhirkontrakddmmyyyy'],
                'status' => ['status', 'statuskaryawan'],
                'work_location' => ['work_location', 'lokasikerja', 'lokasi'],
                'position' => ['position', 'jabatan', 'posisijabatan', 'namaJabatan'],
                'position_id' => ['position_id', 'idjabatan'],
                'department' => ['department', 'departemen', 'bagian'],
                'manager' => ['manager', 'atasan', 'namaatasan', 'emailatasan'],
                'base_salary' => ['base_salary', 'gajipokok', 'gaji'],
                'employer_contribution' => ['employer_contribution', 'iuraperusahaan'],
                'npwp' => ['npwp'],
                'bpjs_number' => ['bpjs', 'nomorbpjs', 'bpjs_number'],
                'bank_account' => ['bank_account', 'rekeningbank', 'norekening', 'rekening'],
                'bank' => ['bank', 'namabank'],
                'join_year' => ['tahungabung'],
                'join_month' => ['bulangabung'],
                'company' => ['company', 'perusahaan'],
                'ptkp' => ['ptkp'],
                'nik' => ['nik'],
                'birth_place' => ['tempatlahir'],
                'address' => ['alamat'],
                'education' => ['pendidikan'],
                'major' => ['jurusan'],
                'blood_type' => ['goldar', 'golongandarah'],
                'disc_character' => ['karakterdisc', 'karakter', 'disc'],
                'note' => ['keterangan', 'catatan'],
                'coretax' => ['cekcoretax', 'coretax'],
            ], ['birth_date', 'join_date', 'contract_end']);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'File tidak dapat dibaca: '.$e->getMessage(),
                'total' => 0, 'imported' => 0, 'failed' => [],
            ], 422);
        }

        if (count($rows) > 2000) {
            return response()->json([
                'message' => 'Maksimal 2000 baris per import.',
                'total' => count($rows), 'imported' => 0, 'failed' => [],
            ], 422);
        }

        $imported = 0;
        $failed = [];

        foreach ($rows as $rowNumber => $row) {
            try {
                $data = $this->prepareImportRow($row);

                $password = trim((string) ($row['password'] ?? ''));
                if ($password === '') {
                    $password = 'password123';
                } elseif (strlen($password) < 8) {
                    throw ValidationException::withMessages([
                        'password' => 'Password minimal 8 karakter (atau kosongkan untuk Password123).',
                    ]);
                }

                $validated = $this->validated(Request::create('/', 'POST', $data));
                foreach (self::PROFILE_FIELDS as $field) {
                    if (($data[$field] ?? null) !== null) {
                        $validated[$field] = $data[$field];
                    }
                }
                $this->createEmployee($validated, $password);
                $imported++;
            } catch (ValidationException $e) {
                $failed[] = [
                    'row' => $rowNumber,
                    'email' => $row['email'] ?? null,
                    'errors' => collect($e->errors())->flatten()->values()->all(),
                ];
            } catch (\Throwable $e) {
                $failed[] = [
                    'row' => $rowNumber,
                    'email' => $row['email'] ?? null,
                    'errors' => [$e->getMessage()],
                ];
            }
        }

        return response()->json([
            'total' => count($rows),
            'imported' => $imported,
            'failed' => $failed,
        ]);
    }

    public function importTemplate()
    {
        // Identik dengan DATA KARYAWAN.xlsx: 24 kolom, urutan & nama sama.
        $headers = ['NO.', 'NAMA', 'company', 'jenis karyawan', 'JABATAN', 'NO INDUK', 'TAHUN GABUNG', 'BULAN GABUNG', 'CEK CORETAX', 'PTKP', 'Gender', 'NIK', 'TEMPAT LAHIR', 'TANGGAL LAHIR', 'ALAMAT', 'NO. HP', 'Email', 'BANK', 'NO REKENING', 'Pendidikan', 'Jurusan', 'goldar', 'KARAKTER (DISC)', 'KETERANGAN'];
        $examples = [
            [1, 'Andi Wijaya (contoh)', 'TB', 'Tetap', 'Admin HR', '202601001', 2026, 1, 'ADA', 'K/3', 'Laki-Laki', '3572030310840004', 'Jakarta', '17 Mei 1995', 'Jl. Contoh No. 1, Jakarta', '081234567890', 'andi.contoh@example.com', 'BCA', '1234567890', 'S1', 'Teknik Informatika', 'L', 'Dominance', ''],
            [2, 'Siti Rahayu (contoh)', 'KKB', 'Tetap', 'Accounting Staff', '202602002', 2026, 2, 'ADA', 'K/2', 'Perempuan', '3578032101690001', 'Surabaya', '23 November 1998', 'Jl. Contoh No. 2, Surabaya', '089876543210', 'siti.contoh@example.com', 'Mandiri', '0987654321', 'S1', 'Akuntansi', 'P', 'Influence', ''],
        ];

        return response()->streamDownload(function () use ($headers, $examples) {
            $out = fopen('php://output', 'w');
            fputcsv($out, $headers);
            foreach ($examples as $example) {
                fputcsv($out, $example);
            }
            fclose($out);
        }, 'template-import-karyawan.csv', ['Content-Type' => 'text/csv']);
    }

    private function createEmployee(array $data, string $password): Employee
    {
        return DB::transaction(function () use ($data, $password) {
            // NO INDUK otomatis: tahun gabung + bulan gabung + nomor urut (2017-01 -> 201701001).
            $prefix = date('Ym', strtotime((string) $data['join_date']));
            $last = Employee::where('code', 'like', $prefix.'%')->pluck('code')->map(fn ($c) => (int) substr($c, 6))->max() ?? 0;
            $data['code'] = $prefix.sprintf('%03d', $last + 1);

            $user = new User([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $password,
            ]);
            $user->forceFill(['role' => 'karyawan'])->save();

            $employee = Employee::create($data + ['user_id' => $user->id]);
            // Riwayat kerja otomatis untuk karyawan baru (manual untuk karyawan lama).
            $employee->load('position.department');
            \App\Models\EmployeeHistory::create([
                'employee_id' => $employee->id,
                'date' => $data['join_date'],
                'type' => 'Penempatan',
                'position_name' => $employee->position?->title ?? '-',
                'department_name' => $employee->position?->department?->name ?? '-',
                'note' => 'Penempatan awal',
            ]);

            return $employee;
        });
    }

    private function prepareImportRow(array $row): array
    {
        $positionId = $row['position_id'] ?? null;
        if ($positionId === null || $positionId === '') {
            $title = trim((string) ($row['position'] ?? ''));
            if ($title === '') {
                throw ValidationException::withMessages(['position' => 'Jabatan wajib diisi.']);
            }

            $query = Position::query()->whereRaw('LOWER(title) = ?', [mb_strtolower($title)]);
            $department = trim((string) ($row['department'] ?? ''));
            if ($department !== '') {
                $query->whereHas('department', fn ($q) => $q->whereRaw('LOWER(name) = ?', [mb_strtolower($department)]));
            }

            $matches = $query->get();
            if ($matches->isEmpty()) {
                throw ValidationException::withMessages(['position' => "Jabatan '{$title}' tidak ditemukan."]);
            }
            if ($matches->count() > 1) {
                throw ValidationException::withMessages(['position' => "Jabatan '{$title}' ada lebih dari satu; isi kolom department untuk membedakan."]);
            }
            $positionId = $matches->first()->id;
        }

        $managerId = null;
        $manager = trim((string) ($row['manager'] ?? ''));
        if ($manager !== '') {
            $query = str_contains($manager, '@')
                ? Employee::query()->whereRaw('LOWER(email) = ?', [mb_strtolower($manager)])
                : Employee::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($manager)]);
            $match = $query->first();
            if (! $match) {
                throw ValidationException::withMessages(['manager' => "Atasan '{$manager}' tidak ditemukan."]);
            }
            $managerId = $match->id;
        }

        $gender = $row['gender'] ?? null;
        if (is_string($gender) && $gender !== '') {
            $g = mb_strtolower(trim($gender));
            $gender = match (true) {
                in_array($g, ['l', 'm', 'male', 'pria', 'laki', 'laki-laki', 'lakilaki'], true) => 'Laki-laki',
                in_array($g, ['w', 'f', 'female', 'wanita', 'perempuan'], true) => 'Perempuan',
                default => $gender,
            };
        }

        $salary = function ($v) {
            if (is_string($v) && preg_match('/^\d{1,3}(\.\d{3})+$/', trim($v))) {
                return (int) str_replace('.', '', trim($v));
            }
            return $v;
        };

        // DATA KARYAWAN.xlsx: gabung TAHUN/BULAN GABUNG jadi tanggal, BANK + NO REKENING jadi satu.
        $joinDate = $row['join_date'] ?? null;
        if (($joinDate === null || $joinDate === '') && ($row['join_year'] ?? null) !== null && ($row['join_year'] ?? '') !== '') {
            $joinDate = sprintf('%04d-%02d-01', (int) $row['join_year'], max(1, min(12, (int) (($row['join_month'] ?? null) ?: 1))));
        }

        $bankAccount = $row['bank_account'] ?? null;
        $bankName = trim((string) ($row['bank'] ?? ''));
        if ($bankAccount === null || $bankAccount === '') {
            $bankAccount = null;
        } elseif ($bankName !== '') {
            $bankAccount = $bankName.' '.$bankAccount;
        }

        $fields = ['name', 'email', 'phone', 'birth_date', 'join_date', 'employment_type', 'contract_end', 'status', 'work_location', 'position_id', 'manager_id', 'base_salary', 'employer_contribution', 'npwp', 'bpjs_number', 'bank_account', ...self::PROFILE_FIELDS];
        $data = [];
        foreach ($fields as $field) {
            $value = match ($field) {
                'position_id' => $positionId,
                'manager_id' => $managerId,
                'gender' => $gender ?? null,
                'join_date' => $joinDate,
                'bank_account' => $bankAccount,
                'base_salary', 'employer_contribution' => $salary($row[$field] ?? null),
                'status' => ($row['status'] ?? null) ?: 'Aktif',
                'employment_type' => ($row['employment_type'] ?? null) ?: 'Tetap',
                default => $row[$field] ?? null,
            };
            $data[$field] = $value === '' ? null : $value;
        }
        if ($data['base_salary'] === null) {
            $data['base_salary'] = 0; // data tanpa kolom gaji (mis. DATA KARYAWAN.xlsx)
        }
        $data['gender'] = $gender === '' ? null : $gender;
        foreach (['phone', 'npwp', 'bpjs_number', 'bank_account', 'nik', 'ptkp', 'company', 'coretax'] as $stringField) {
            if (isset($data[$stringField])) {
                $data[$stringField] = (string) $data[$stringField];
            }
        }
        if ($data['employer_contribution'] === null) {
            unset($data['employer_contribution']);
        }

        return $data;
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
            'contract_end' => ['nullable', 'date', 'after:join_date'],
            'status' => ['sometimes', Rule::in(['Aktif', 'Cuti Panjang', 'Nonaktif'])],
            'work_location' => ['nullable', 'string', 'max:255'],
            'payroll_scheme' => ['nullable', Rule::in(['Kontrak 1 Tahun', 'Kontrak 3 Bulan'])],
            'payroll_category' => ['nullable', Rule::in(['KKB', 'TB'])],
            'payroll_location' => ['nullable', Rule::in(['WS', 'LK'])],
            'payroll_kkb_daily_rate' => ['nullable', 'numeric', 'min:0', 'max:9999999999', 'decimal:0,2'],
            'payroll_tb_daily_rate' => ['nullable', 'numeric', 'min:0', 'max:9999999999', 'decimal:0,2'],
            'position_id' => ['required', 'integer', 'exists:positions,id'],
            'manager_id' => ['nullable', 'integer', 'exists:employees,id'],
            'base_salary' => ['sometimes', 'integer', 'min:0'],
            'employer_contribution' => ['sometimes', 'integer', 'min:0'],
            'npwp' => ['nullable', 'string', 'max:50'],
            'bpjs_number' => ['nullable', 'string', 'max:50'],
            'bank_account' => ['nullable', 'string', 'max:100'],
            'company' => ['nullable', 'string', 'max:100'],
            'ptkp' => ['nullable', 'string', 'max:20'],
            'nik' => ['nullable', 'string', 'max:50'],
            'birth_place' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:1000'],
            'education' => ['nullable', 'string', 'max:100'],
            'major' => ['nullable', 'string', 'max:100'],
            'blood_type' => ['nullable', 'string', 'max:10'],
            'disc_character' => ['nullable', 'string', 'max:100'],
            'note' => ['nullable', 'string', 'max:1000'],
            'coretax' => ['nullable', 'string', 'max:50'],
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
