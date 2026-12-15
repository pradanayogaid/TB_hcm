<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        abort_unless((bool) $request->user()?->is_active, 403, 'Akun tidak aktif.');
        abort_unless(in_array($request->user()?->role, $roles, true), 403, 'Tidak punya akses.');

        return $next($request);
    }
}
