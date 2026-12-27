<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Models\User;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(fn () => app(\App\Services\AttendanceReviewService::class)->queueUnclosed())
    ->everyFiveMinutes()
    ->name('attendance-unclosed-review');

Artisan::command('hcm:reset-local-database', function () {
    $email = env('HCM_INITIAL_ADMIN_EMAIL');
    $password = env('HCM_INITIAL_ADMIN_PASSWORD');
    if (! is_string($email) || ! filter_var($email, FILTER_VALIDATE_EMAIL)
        || ! is_string($password) || strlen($password) < 8) {
        $this->error('Set HCM_INITIAL_ADMIN_EMAIL and HCM_INITIAL_ADMIN_PASSWORD for this process (password minimum 8 characters).');
        return self::FAILURE;
    }
    if (config('database.default') !== 'pgsql' || config('database.connections.pgsql.database') !== 'tekber_hcm_local') {
        $this->error('Reset dibatasi untuk database lokal tekber_hcm_local.');
        return self::FAILURE;
    }

    $this->call('migrate:fresh', ['--force' => true]);
    $admin = User::create(['name' => 'Super Admin', 'email' => strtolower(trim($email)), 'password' => $password]);
    $admin->forceFill(['role' => 'admin', 'is_active' => true])->save();
    $this->info('Database lokal direset; akun admin awal berhasil dibuat.');
    return self::SUCCESS;
})->purpose('Reset database HCM lokal dan buat satu akun admin awal.');

Artisan::command('hcm:create-admin', function () {
    if (User::where('role', 'admin')->exists()) {
        $this->error('Admin sudah ada. Command ini hanya untuk bootstrap admin pertama.');
        return self::FAILURE;
    }

    $name = trim((string) $this->ask('Nama admin'));
    $email = strtolower(trim((string) $this->ask('Email admin')));
    $password = (string) $this->secret('Password awal (minimal 12 karakter)');
    $confirmation = (string) $this->secret('Ulangi password awal');

    if ($name === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 12 || $password !== $confirmation) {
        $this->error('Nama/email tidak valid, password kurang dari 12 karakter, atau konfirmasi tidak cocok.');
        return self::FAILURE;
    }

    if (User::where('email', $email)->exists()) {
        $this->error('Email tersebut sudah digunakan akun lain.');
        return self::FAILURE;
    }

    $admin = User::create(['name' => $name, 'email' => $email, 'password' => $password]);
    $admin->forceFill(['role' => 'admin', 'is_active' => true])->save();

    $this->info('Akun admin pertama berhasil dibuat.');
    return self::SUCCESS;
})->purpose('Buat akun admin pertama melalui prompt aman tanpa password dalam command line.');
