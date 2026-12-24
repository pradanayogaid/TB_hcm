<?php

namespace App\Support;

use App\Models\ApplicantAccount;
use App\Models\ApplicantDocument;
use App\Models\ApplicantProfileDocument;
use App\Models\RecruitmentApplicant;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ApplicantDocuments
{
    public const TYPES = [
        'SURAT-LAMARAN', 'CV', 'PORTOFOLIO', 'IJAZAH',
        'TRANSKRIP', 'KTP', 'NPWP', 'LAINNYA',
    ];

    public static function rules(): array
    {
        return [
            'documents' => ['nullable', 'array', 'max:10'],
            'documents.*' => ['file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:5120'],
        ];
    }

    /**
     * Pastikan semua nama file mengikuti ketentuan SEBELUM data dibuat,
     * agar tidak ada data tersimpan tanpa dokumen saat ditolak.
     *
     * @param  array<int, UploadedFile>  $files
     */
    public static function assertNames(array $files): void
    {
        foreach ($files as $file) {
            $original = $file->getClientOriginalName();

            if (! self::typeFromName($original)) {
                throw ValidationException::withMessages([
                    'documents' => 'Nama file "' . $original . '" salah. Awali dengan jenis dokumen: '
                        . implode(', ', self::TYPES)
                        . '. Contoh: CV_Budi-Santoso.pdf',
                ]);
            }
        }
    }

    /**
     * Simpan dokumen lamaran milik satu pelamar.
     *
     * @param  array<int, UploadedFile>  $files
     */
    public static function store(RecruitmentApplicant $applicant, array $files): void
    {
        foreach (self::saveFiles('applicant-documents/' . $applicant->code . '/', $files) as $doc) {
            ApplicantDocument::create($doc + ['applicant_id' => $applicant->id]);
        }
    }

    /**
     * Simpan dokumen profil milik akun pelamar.
     *
     * @param  array<int, UploadedFile>  $files
     * @return array<int, ApplicantProfileDocument>
     */
    public static function storeForAccount(ApplicantAccount $account, array $files): array
    {
        $created = [];

        foreach (self::saveFiles('applicant-documents/account-' . $account->id . '/', $files) as $doc) {
            $created[] = ApplicantProfileDocument::create($doc + ['applicant_account_id' => $account->id]);
        }

        return $created;
    }

    /**
     * @param  array<int, UploadedFile>  $files
     * @return array<int, array{type:string, original_name:string, path:string, mime:string, size:int}>
     */
    private static function saveFiles(string $base, array $files): array
    {
        self::assertNames($files);
        $saved = [];

        foreach ($files as $file) {
            $original = $file->getClientOriginalName();

            $safe = preg_replace('/[^A-Za-z0-9._-]/', '-', $original);
            $name = $safe;
            $n = 1;
            while (Storage::disk('local')->exists($base . $name)) {
                $name = pathinfo($safe, PATHINFO_FILENAME) . '-' . $n . '.' . pathinfo($safe, PATHINFO_EXTENSION);
                $n++;
            }

            Storage::disk('local')->putFileAs($base, $file, $name);

            $saved[] = [
                'type' => self::typeFromName($original),
                'original_name' => $original,
                'path' => $base . $name,
                'mime' => $file->getClientMimeType() ?: 'application/octet-stream',
                'size' => (int) $file->getSize(),
            ];
        }

        return $saved;
    }

    public static function typeFromName(string $name): ?string
    {
        $base = pathinfo($name, PATHINFO_FILENAME);

        foreach (self::TYPES as $type) {
            $words = str_replace('\-', '[ _-]?', preg_quote($type, '/'));
            if (preg_match('/^' . $words . '[ _-]/i', $base)) {
                return $type;
            }
        }

        return null;
    }
}
