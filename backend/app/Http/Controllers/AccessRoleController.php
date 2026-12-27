<?php

namespace App\Http\Controllers;

use App\Models\AccessRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AccessRoleController extends Controller
{
    public function index()
    {
        return [
            'permissions' => config('hcm_permissions', []),
            'roles' => AccessRole::query()->orderBy('name')->get()->map(fn (AccessRole $role) => [
                'id' => $role->id, 'key' => $role->key, 'name' => $role->name, 'description' => $role->description,
                'permissions' => $role->permissions ?? [], 'is_system' => $role->is_system,
                'users_count' => User::where('role', $role->key)->count(),
            ]),
        ];
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $role = AccessRole::create([
            // Code role is the stable permission key; users.role is varchar(20).
            'key' => trim($data['code']),
            'name' => trim($data['name']),
            'description' => $data['description'] ?? null,
            'permissions' => array_values(array_unique($data['permissions'] ?? [])),
            'is_system' => false,
        ]);

        return response()->json(['key' => $role->key], 201);
    }

    public function update(Request $request, AccessRole $accessRole)
    {
        $data = $this->validated($request, $accessRole);
        $accessRole->update([
            'name' => trim($data['name']),
            'description' => $data['description'] ?? null,
            'permissions' => array_values(array_unique($data['permissions'] ?? [])),
        ]);

        return response()->noContent();
    }

    public function destroy(AccessRole $accessRole)
    {
        abort_if($accessRole->is_system, 422, 'Role bawaan tidak dapat dihapus.');
        abort_if(User::where('role', $accessRole->key)->exists(), 422, 'Pindahkan akun dari role ini sebelum menghapusnya.');
        $accessRole->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?AccessRole $role = null): array
    {
        $permissionKeys = array_column(config('hcm_permissions', []), 'key');

        return $request->validate([
            ...($role ? [] : ['code' => ['required', 'string', 'max:20', 'regex:/^[A-Za-z][A-Za-z0-9_-]{1,19}$/', Rule::unique('access_roles', 'key')]]),
            'name' => ['required', 'string', 'max:100', Rule::unique('access_roles', 'name')->ignore($role?->id)],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', Rule::in($permissionKeys)],
        ]);
    }
}
