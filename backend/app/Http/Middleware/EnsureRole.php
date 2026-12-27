<?php

namespace App\Http\Middleware;

use App\Models\AccessRole;
use App\Support\HcmPagePermission;
use Closure;
use Illuminate\Http\Request;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        abort_unless((bool) $request->user()?->is_active, 403, 'Akun tidak aktif.');
        $user = $request->user();
        if ($user?->role === 'admin') {
            return $next($request);
        }
        $role = AccessRole::where('key', $user?->role)->first();
        $permission = HcmPagePermission::forPath($request->path());
        abort_unless($role && $permission && count(array_intersect($permission, $role->permissions ?? [])) > 0, 403, 'Tidak punya permission untuk fitur ini.');

        return $next($request);
    }

}
