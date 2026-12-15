<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

class ConditionalSanctumStateful
{
    public function handle(Request $request, \Closure $next)
    {
        if ($request->is('api/public/recruitment/*')) {
            return $next($request);
        }

        return app(EnsureFrontendRequestsAreStateful::class)
            ->handle($request, $next);
    }
}
