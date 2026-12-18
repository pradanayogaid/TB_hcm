<?php

namespace App\Http\Middleware;

use App\Models\ApplicantAccount;
use Laravel\Sanctum\PersonalAccessToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApplicantAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $plainTextToken = $request->bearerToken();

        if (!$plainTextToken) {
            return response()->json(['message' => 'Token pelamar tidak ditemukan.'], 401);
        }

        $accessToken = PersonalAccessToken::findToken($plainTextToken);
        $account = $accessToken?->tokenable;

        if (!$account instanceof ApplicantAccount) {
            return response()->json(['message' => 'Token bukan milik akun pelamar.'], 403);
        }

        if (!$account->is_active) {
            return response()->json(['message' => 'Akun pelamar tidak aktif.'], 403);
        }

        $account->withAccessToken($accessToken);
        $request->setUserResolver(fn () => $account);

        return $next($request);
    }
}
