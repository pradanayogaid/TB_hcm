<?php

namespace App\Support;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class BroadcastMailSettings
{
    public function row(): ?object
    {
        if (! Schema::hasTable('broadcast_mail_settings')) {
            return null;
        }

        return DB::table('broadcast_mail_settings')->where('id', 1)->first();
    }

    public function password(?object $row = null): ?string
    {
        $row ??= $this->row();
        if ($row?->app_password_ciphertext) {
            try {
                return Crypt::decryptString($row->app_password_ciphertext);
            } catch (\Throwable $exception) {
                Log::error('Tidak dapat membaca App Password email broadcast yang terenkripsi.', [
                    'error' => $exception->getMessage(),
                ]);
                return null;
            }
        }

        $envPassword = config('mail.mailers.smtp.password');
        return is_string($envPassword) && $envPassword !== '' ? $envPassword : null;
    }

    public function sender(?object $row = null): ?string
    {
        $row ??= $this->row();
        return $row?->sender_email ?: (config('mail.mailers.smtp.username') ?: null);
    }

    public function apply(): void
    {
        $row = $this->row();
        if (! $row) {
            return;
        }

        $sender = $this->sender($row);
        $password = $this->password($row);

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.transport' => 'smtp',
            'mail.mailers.smtp.scheme' => 'smtp',
            'mail.mailers.smtp.host' => 'smtp.gmail.com',
            'mail.mailers.smtp.port' => 587,
            'mail.mailers.smtp.username' => $sender,
            'mail.mailers.smtp.password' => $password,
            'mail.from.address' => $sender,
            'mail.from.name' => config('app.name'),
        ]);
    }

    public function snapshot(): array
    {
        $row = $this->row();

        return [
            'sender_email' => $this->sender($row),
            'app_password_set' => (bool) $this->password($row),
            'smtp_host' => 'smtp.gmail.com',
            'smtp_port' => 587,
        ];
    }
}
