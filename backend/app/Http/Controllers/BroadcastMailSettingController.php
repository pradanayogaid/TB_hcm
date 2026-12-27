<?php

namespace App\Http\Controllers;

use App\Support\BroadcastMailSettings;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class BroadcastMailSettingController extends Controller
{
    public function show(BroadcastMailSettings $settings)
    {
        return response()->json($settings->snapshot());
    }

    public function update(Request $request, BroadcastMailSettings $settings)
    {
        $data = $request->validate([
            'sender_email' => ['required', 'email:rfc', 'max:254'],
            'app_password' => ['nullable', 'string', 'max:64'],
        ]);

        $sender = strtolower(trim($data['sender_email']));
        $newPassword = isset($data['app_password']) ? preg_replace('/\s+/', '', $data['app_password']) : '';
        if ($newPassword !== '' && ! preg_match('/^[A-Za-z0-9]{16}$/', $newPassword)) {
            throw ValidationException::withMessages([
                'app_password' => 'App Password Gmail harus terdiri dari 16 karakter. Hapus spasi pemisah jika ada.',
            ]);
        }

        $row = $settings->row();
        $currentSender = $settings->sender($row);
        $currentPassword = $settings->password($row);
        if ($newPassword === '' && (! $currentPassword || strtolower((string) $currentSender) !== $sender)) {
            throw ValidationException::withMessages([
                'app_password' => 'Masukkan App Password untuk alamat Gmail ini. Kredensial tidak dapat dipindahkan dari alamat pengirim yang berbeda.',
            ]);
        }

        $passwordCiphertext = $newPassword !== ''
            ? Crypt::encryptString($newPassword)
            : ($row?->app_password_ciphertext ?: Crypt::encryptString((string) $currentPassword));

        DB::table('broadcast_mail_settings')->updateOrInsert(
            ['id' => 1],
            [
                'sender_email' => $sender,
                'app_password_ciphertext' => $passwordCiphertext,
                'created_at' => $row?->created_at ?? now(),
                'updated_at' => now(),
            ],
        );

        $settings->apply();
        Mail::purge('smtp');

        return response()->json([
            'message' => 'Pengaturan email broadcast berhasil disimpan.',
            ...$settings->snapshot(),
        ]);
    }

    public function test(BroadcastMailSettings $settings)
    {
        $settings->apply();
        if (! config('mail.mailers.smtp.username') || ! config('mail.mailers.smtp.password')) {
            throw ValidationException::withMessages([
                'smtp' => 'Email pengirim dan App Password belum diatur.',
            ]);
        }

        try {
            Mail::purge('smtp');
            Mail::mailer('smtp')->getSymfonyTransport()->start();
            Mail::mailer('smtp')->getSymfonyTransport()->stop();
        } catch (\Throwable $exception) {
            Log::warning('Uji koneksi SMTP broadcast gagal.', ['error' => $exception->getMessage()]);
            throw ValidationException::withMessages([
                'smtp' => 'Koneksi Gmail gagal. Periksa alamat Gmail, App Password, dan akses jaringan server.',
            ]);
        }

        return response()->json(['message' => 'Koneksi Gmail berhasil. Tidak ada email yang dikirim saat pengujian.']);
    }
}
