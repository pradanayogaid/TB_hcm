<?php

namespace App\Http\Middleware;

use App\Models\AccessRole;
use App\Support\HcmPagePermission;
use Closure;
use Illuminate\Http\Request;

class EnsurePagePermission
{
    public function handle(Request $request, Closure $next)
    {
        $permission = HcmPagePermission::forPath($request->path());
        $user = $request->user();
        if (! $user || ! $permission || $user->role === 'admin') {
            return $next($request);
        }

        $role = AccessRole::where('key', $user->role)->first();
        abort_unless($role && count(array_intersect($permission, $role->permissions ?? [])) > 0, 403, 'Role akun ini tidak memiliki permission untuk fitur tersebut.');

        return $next($request);
    }
}
