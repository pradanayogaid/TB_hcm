<?php

namespace App\Http\Middleware;

use App\Models\ApplicantAccount;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApplicantAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $account = $request->user();

        if (!$account instanceof ApplicantAccount) {
            return response()->json([
                'message' => 'Akses khusus akun pelamar.',
            ], 403);
        }

        if (!$account->is_active) {
            return response()->json([
                'message' => 'Akun pelamar tidak aktif.',
            ], 403);
        }

        return $next($request);
    }
}
