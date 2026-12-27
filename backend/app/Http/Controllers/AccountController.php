<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    private const SUPER_ADMIN_EMAIL = 'super@tekber.co.id';

    public function index()
    {
        return [
            'users' => User::with('roleDefinition:id,key,name')->whereRaw('lower(email) <> ?', [self::SUPER_ADMIN_EMAIL])
                ->orderBy('name')->get(['id', 'name', 'email', 'role', 'is_active'])
                ->map(fn (User $user) => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email,
                    'role' => $user->role, 'role_name' => $user->roleDefinition?->name ?? ($user->role === 'admin' ? 'Admin' : 'Role belum tersedia'), 'is_active' => $user->is_active]),
            'roles' => \App\Models\AccessRole::orderBy('name')->get(['key', 'name']),
            // karyawan aktif yang belum punya akun
            'unlinked' => Employee::whereNull('user_id')->where('status', '!=', 'Nonaktif')
                ->orderBy('name')->get(['id', 'name', 'email']),
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['nullable', 'integer', 'exists:employees,id', 'required_without:name'],
            'name' => ['nullable', 'string', 'max:255', 'required_without:employee_id'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email', 'required_without:employee_id'],
            'role' => ['required', 'exists:access_roles,key'],
            'password' => ['required', 'string', 'min:8'],
        ], [
            'password.min' => 'Password minimal 8 karakter.',
            'email.unique' => 'Email ini sudah dipakai akun lain.',
        ]);

        // Tanpa employee_id: buat user mandiri (tanpa data karyawan) untuk login.
        if (empty($data['employee_id'])) {
            $user = new User(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
            $user->forceFill(['role' => $data['role']])->save();

            return response()->noContent();
        }

        $employee = Employee::findOrFail($data['employee_id']);

        if ($employee->user_id || User::where('email', $employee->email)->exists()) {
            throw ValidationException::withMessages(['employee_id' => 'Karyawan atau email ini sudah punya akun.']);
        }

        DB::transaction(function () use ($employee, $data) {
            $user = new User(['name' => $employee->name, 'email' => $employee->email, 'password' => $data['password']]);
            $user->forceFill(['role' => $data['role']])->save();
            $employee->update(['user_id' => $user->id]);
        });

        return response()->noContent();
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'role' => ['required', 'exists:access_roles,key'],
            'password' => ['nullable', 'string', 'min:8'],
        ], ['password.min' => 'Password minimal 8 karakter.']);

        if ($user->is($request->user()) && ($data['role'] !== $user->role || ! empty($data['password']))) {
            throw ValidationException::withMessages(['role' => 'Akun sendiri tidak bisa diubah dari sini.']);
        }

        $user->forceFill(['role' => $data['role']]);
        if (! empty($data['password'])) {
            $user->password = $data['password'];
        }
        $user->save();

        return response()->noContent();
    }

    public function disable(Request $request, User $user)
    {
        abort_if($user->is($request->user()), 422, 'Tidak bisa menonaktifkan akun sendiri.');

        $user->forceFill(['is_active' => false])->save();

        return response()->noContent();
    }

    public function activate(Request $request, User $user)
    {
        $user->forceFill(['is_active' => true])->save();

        return response()->noContent();
    }
}
