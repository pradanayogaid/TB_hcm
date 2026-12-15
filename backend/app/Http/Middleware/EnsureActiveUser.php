<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;

class EnsureActiveUser
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        if (
            $user instanceof User
            && ! (bool) $user->is_active
            && ! $request->is('api/logout')
        ) {
            abort(403, 'Akun tidak aktif. Hubungi administrator.');
        }

        return $next($request);
    }
}
