<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard('web')->attemptWhen($credentials, fn ($user) => (bool) $user->is_active && ! Employee::where("user_id", $user->id)->where("status", "Nonaktif")->exists())) {
            throw ValidationException::withMessages(['email' => 'Email atau password salah.']);
        }

        $request->session()->regenerate();

        return $this->me($request);
    }

    public function me(Request $request)
    {
        $user = Auth::guard('web')->user() ?? $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'role_name' => $user->roleDefinition?->name ?? ($user->role === 'admin' ? 'Admin' : null),
            'permissions' => $user->roleDefinition?->permissions ?? [],
            'is_active' => (bool) $user->is_active,
            'account_created_at' => $user->created_at?->toDateString(),
            'employee' => Employee::query()
                ->select([
                    'id', 'code', 'user_id', 'position_id', 'manager_id',
                    'name', 'join_date', 'employment_type',
                    'work_location', 'status',
                ])
                ->with([
                    'position:id,department_id,title,level',
                    'position.department:id,name,location',
                    'manager:id,name,code',
                ])
                ->where('user_id', $user->id)
                ->first(),
        ]);
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
