<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ActiveProjectService
{
    public function active(): array
    {
        $url = config('services.active_projects.url');
        $token = config('services.active_projects.token');
        abort_if(blank($url) || blank($token), 503, 'Konfigurasi integrasi proyek aktif belum lengkap.');

        try {
            $response = Http::acceptJson()
                ->withToken($token)
                ->connectTimeout(3)
                ->timeout(8)
                ->get($url);
        } catch (ConnectionException $exception) {
            report($exception);
            abort(502, 'Tidak dapat menghubungi layanan proyek aktif.');
        }

        if (! $response->successful()) {
            Log::warning('Active projects integration request failed.', ['status' => $response->status()]);
            abort(502, $response->unauthorized()
                ? 'Autentikasi layanan proyek aktif ditolak.'
                : 'Layanan proyek aktif gagal memberikan data.');
        }

        $payload = $response->json();
        if (! is_array($payload) || (isset($payload['success']) && $payload['success'] !== true)) {
            abort(502, 'Format respons layanan proyek aktif tidak valid.');
        }

        $projects = $payload['data'] ?? $payload['projects'] ?? $payload;
        if (is_array($projects) && isset($projects['projects']) && is_array($projects['projects'])) {
            $projects = $projects['projects'];
        }

        if (! is_array($projects) || ! array_is_list($projects)) {
            abort(502, 'Format respons layanan proyek aktif tidak valid.');
        }

        $normalized = [];
        foreach ($projects as $project) {
            if (! is_array($project)) {
                abort(502, 'Format respons layanan proyek aktif tidak valid.');
            }

            $code = $project['code'] ?? $project['project_code'] ?? null;
            $name = $project['name'] ?? $project['project_name'] ?? null;
            if (! is_string($code) || trim($code) === '' || ! is_string($name) || trim($name) === '') {
                abort(502, 'Respons proyek aktif wajib memuat kode dan nama proyek.');
            }

            $normalized[] = [
                'id' => trim($code),
                'name' => trim($name),
                'status' => 'Aktif',
            ];
        }

        return $normalized;
    }
}
