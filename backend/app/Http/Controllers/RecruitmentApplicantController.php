<?php

namespace App\Http\Controllers;

use App\Models\ApplicantAccount;
use App\Models\ApplicantDocument;
use App\Models\ApplicantProfileDocument;
use App\Models\RecruitmentApplicant;
use App\Models\RecruitmentVacancy;
use App\Support\ApplicantDocuments;
use App\Support\SpreadsheetReader;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class RecruitmentApplicantController extends Controller
{
    private const STAGES = [
        'Screening', 'Interview',
        'Offering', 'Diterima', 'Ditolak',
    ];

    // Daftar kandidat untuk HCM internal.
    public function index()
    {
        return RecruitmentApplicant::with(['vacancy', 'documents', 'account.profile'])
            ->orderByDesc('applied_at')
            ->get()
            ->map(fn ($applicant) => $this->toHcm($applicant));
    }

    // Penambahan kandidat oleh HRD melalui form HCM.
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'vacancy' => ['required', 'string', 'exists:recruitment_vacancies,code'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'source' => ['nullable', 'string', 'max:100'],
            'score' => ['nullable', 'integer', 'min:0', 'max:100'],
        ]);

        $applicant = DB::transaction(function () use ($data) {
            $vacancy = RecruitmentVacancy::where('code', $data['vacancy'])
                ->lockForUpdate()->firstOrFail();

            $applicant = RecruitmentApplicant::create([
                'code' => $this->nextCode(),
                'vacancy_id' => $vacancy->id,
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'source' => $data['source'] ?? null,
                'score' => $data['score'] ?? 0,
                'stage' => 'Screening',
                'status' => 'Proses',
                'applied_at' => now(),
            ]);

            $vacancy->increment('applicants');

            return $applicant;
        });

        return response()->json(
            $this->toHcm($applicant->fresh()->load('vacancy')),
            201
        );
    }

    // Import data pelamar dari .xlsx/.xls/.csv (maks 5 MB), per-baris partial success.
    public function import(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'max:5120'],
        ]);
        $ext = strtolower($request->file('file')->getClientOriginalExtension());
        if (! in_array($ext, ['xlsx', 'xls', 'csv'], true)) {
            throw ValidationException::withMessages(['file' => 'Format file harus .xlsx, .xls, atau .csv.']);
        }

        try {
            $rows = SpreadsheetReader::toRows($request->file('file'), [
                'name' => ['nama', 'namalengkap', 'name', 'full_name'],
                'email' => ['email'],
                'phone' => ['phone', 'telepon', 'notelp', 'nohp'],
                'vacancy' => ['vacancy', 'lowongan', 'kodelowongan', 'namalowongan', 'posisi'],
                'source' => ['source', 'sumber'],
                'score' => ['score', 'skor'],
                'stage' => ['stage', 'tahap', 'tahapseleksi'],
                'applied_at' => ['applied_at', 'tanggalmelamar', 'melamar', 'tanggal'],
            ], ['applied_at']);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'File tidak dapat dibaca: '.$e->getMessage(),
                'total' => 0, 'imported' => 0, 'failed' => [],
            ], 422);
        }

        if (count($rows) > 2000) {
            return response()->json([
                'message' => 'Maksimal 2000 baris per import.',
                'total' => count($rows), 'imported' => 0, 'failed' => [],
            ], 422);
        }

        $imported = 0;
        $failed = [];

        foreach ($rows as $rowNumber => $row) {
            try {
                $vacancy = $this->resolveVacancy((string) ($row['vacancy'] ?? ''));

                $stageRaw = trim((string) ($row['stage'] ?? ''));
                $stage = 'Screening';
                if ($stageRaw !== '') {
                    $stage = collect(self::STAGES)->first(
                        fn ($s) => mb_strtolower($s) === mb_strtolower($stageRaw)
                    );
                    if (! $stage) {
                        throw ValidationException::withMessages(['stage' => "Tahap '{$stageRaw}' tidak dikenal."]);
                    }
                }

                $data = Validator::make([
                    'name' => $row['name'] ?? null,
                    'email' => $row['email'] ?? null,
                    'phone' => $row['phone'] ?? null,
                    'source' => $row['source'] ?? null,
                    'score' => ($row['score'] ?? '') === '' || ($row['score'] ?? null) === null ? null : $row['score'],
                    'applied_at' => $row['applied_at'] ?? null,
                ], [
                    'name' => ['required', 'string', 'max:255'],
                    'email' => ['required', 'email', 'max:255'],
                    'phone' => ['nullable', 'string', 'max:50'],
                    'source' => ['nullable', 'string', 'max:100'],
                    'score' => ['nullable', 'integer', 'min:0', 'max:100'],
                    'applied_at' => ['nullable', 'date'],
                ])->validate();

                $email = mb_strtolower(trim($data['email']));
                $duplicate = RecruitmentApplicant::where('vacancy_id', $vacancy->id)
                    ->whereRaw('LOWER(email) = ?', [$email])
                    ->exists();
                if ($duplicate) {
                    throw ValidationException::withMessages([
                        'email' => 'Duplikat: email sudah terdaftar pada lowongan ini.',
                    ]);
                }

                DB::transaction(function () use ($vacancy, $data, $stage) {
                    $locked = RecruitmentVacancy::whereKey($vacancy->id)->lockForUpdate()->firstOrFail();

                    RecruitmentApplicant::create([
                        'code' => $this->nextCode(),
                        'vacancy_id' => $locked->id,
                        'name' => $data['name'],
                        'email' => $data['email'],
                        'phone' => $data['phone'] ?? null,
                        'source' => $data['source'] ?? null,
                        'score' => $data['score'] ?? 0,
                        'stage' => $stage,
                        'status' => in_array($stage, ['Diterima', 'Ditolak'], true) ? 'Selesai' : 'Proses',
                        'applied_at' => $data['applied_at'] ?? now(),
                    ]);

                    $locked->increment('applicants');
                });

                $imported++;
            } catch (ValidationException $e) {
                $failed[] = [
                    'row' => $rowNumber,
                    'email' => $row['email'] ?? null,
                    'errors' => collect($e->errors())->flatten()->values()->all(),
                ];
            } catch (\Throwable $e) {
                $failed[] = [
                    'row' => $rowNumber,
                    'email' => $row['email'] ?? null,
                    'errors' => [$e->getMessage()],
                ];
            }
        }

        return response()->json([
            'total' => count($rows),
            'imported' => $imported,
            'failed' => $failed,
        ]);
    }

    public function importTemplate()
    {
        $headers = ['name', 'email', 'phone', 'vacancy', 'source', 'score', 'stage', 'applied_at'];
        $example = ['Contoh Nama', 'contoh@email.com', '0812', 'Kode Lowongan (mis. VAC-001)', 'LinkedIn', '70', 'Screening', '2026-12-01'];

        return response()->streamDownload(function () use ($headers, $example) {
            $out = fopen('php://output', 'w');
            fputcsv($out, $headers);
            fputcsv($out, $example);
            fclose($out);
        }, 'template-import-rekrutmen.csv', ['Content-Type' => 'text/csv']);
    }

    private function resolveVacancy(string $value): RecruitmentVacancy
    {
        $value = trim($value);
        if ($value === '') {
            throw ValidationException::withMessages(['vacancy' => 'Lowongan/kode lowongan wajib diisi.']);
        }

        $byCode = RecruitmentVacancy::where('code', $value)->first();
        if ($byCode) {
            return $byCode;
        }

        $matches = RecruitmentVacancy::whereRaw('LOWER(title) = ?', [mb_strtolower($value)])->get();
        if ($matches->isEmpty()) {
            throw ValidationException::withMessages(['vacancy' => "Lowongan '{$value}' tidak ditemukan (isi kode lowongan)."]);
        }
        if ($matches->count() > 1) {
            throw ValidationException::withMessages(['vacancy' => "Lowongan '{$value}' ambigu; gunakan kode lowongan."]);
        }

        return $matches->first();
    }

    // Perubahan tahap seleksi dari pipeline HCM.
    public function updateStage(Request $request, RecruitmentApplicant $applicant)
    {
        $data = $request->validate([
            'stage' => ['required', Rule::in(self::STAGES)],
            'score' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100'],
        ]);

        $applicant->stage = $data['stage'];
        $applicant->status = in_array($data['stage'], ['Diterima', 'Ditolak'])
            ? 'Selesai' : 'Proses';

        if (array_key_exists('score', $data)) {
            $applicant->score = $data['score'] ?? 0;
        }

        $applicant->save();

        return response()->json(
            $this->toHcm($applicant->fresh()->load('vacancy'))
        );
    }

    // API publik: hanya lowongan yang aktif dan belum melewati tanggal penutupan.
    public function publicVacancies()
    {
        return RecruitmentVacancy::query()
            ->where('visibility', 'Published')
            ->where('status', 'Dibuka')
            ->whereDate('closing_at', '>=', today())
            ->orderByDesc('published_at')
            ->get()
            ->map(fn ($v) => [
                'code' => $v->code,
                'slug' => $v->slug,
                'title' => $v->title,
                'dept' => $v->dept,
                'type' => $v->type,
                'location' => $v->location,
                'opened' => $v->opened_at?->format('Y-m-d'),
                'closing' => $v->closing_at?->format('Y-m-d'),
                'summary' => $v->summary,
                'description' => $v->description,
                'requirements' => $v->requirements,
                'benefits' => $v->benefits,
                'meta_title' => $v->meta_title,
                'meta_description' => $v->meta_description,
            ]);
    }

    // API publik: menerima lamaran dan memberikan token status rahasia.
    public function publicApply(Request $request)
    {
        $data = $request->validate(array_merge([
            'vacancy_code' => ['required', 'string', 'exists:recruitment_vacancies,code'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'source' => ['nullable', 'string', 'max:100'],
        ], ApplicantDocuments::rules()));

        ApplicantDocuments::assertNames($request->file('documents', []));

        $token = Str::random(64);

        $applicant = DB::transaction(function () use ($data, $token) {
            $vacancy = RecruitmentVacancy::where('code', $data['vacancy_code'])
                ->lockForUpdate()->firstOrFail();

            abort_unless(
                $vacancy->visibility === 'Published'
                && $vacancy->status === 'Dibuka'
                && $vacancy->closing_at
                && $vacancy->closing_at->toDateString() >= today()->toDateString(),
                422,
                'Lowongan sudah tidak menerima lamaran.'
            );

            $applicant = RecruitmentApplicant::create([
                'code' => $this->nextCode(),
                'vacancy_id' => $vacancy->id,
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'source' => $data['source'] ?? 'Portal Karier',
                'score' => 0,
                'stage' => 'Screening',
                'status' => 'Proses',
                'applied_at' => now(),
                'tracking_token_hash' => hash('sha256', $token),
            ]);

            $vacancy->increment('applicants');

            return $applicant;
        });

        ApplicantDocuments::store($applicant, $request->file('documents', []));

        return response()->json([
            'message' => 'Lamaran berhasil diterima.',
            'application_code' => $applicant->code,
            'tracking_token' => $token,
        ], 201);
    }

    // Cek status hanya menggunakan token rahasia, bukan nomor lamaran saja.
    public function publicStatus(Request $request)
    {
        $data = $request->validate([
            'tracking_token' => ['required', 'string', 'size:64'],
        ]);

        $applicant = RecruitmentApplicant::with('vacancy')
            ->where('tracking_token_hash', hash('sha256', $data['tracking_token']))
            ->first();

        abort_unless($applicant, 404, 'Referensi lamaran tidak ditemukan.');

        return response()->json([
            'application_code' => $applicant->code,
            'name' => $applicant->name,
            'vacancy' => $applicant->vacancy?->title,
            'stage' => $applicant->stage,
            'status' => $applicant->status,
            'applied' => $applicant->applied_at?->format('Y-m-d'),
            'offering' => $applicant->offeringLetters()->latest('id')->first()?->toPublic(),
        ]);
    }

    private function nextCode(): string
    {
        // Angka 81 menjaga kelanjutan dari data demo HCM APL-2026-081.
        $last = RecruitmentApplicant::where('code', 'like', 'APL-' . now()->format('Y') . '-%')
            ->lockForUpdate()
            ->pluck('code')
            ->map(fn ($code) => (int) substr($code, strrpos($code, '-') + 1))
            ->max() ?? 0;

        $number = max(81, $last) + 1;

        return 'APL-' . now()->format('Y') . '-' .
            str_pad((string) $number, 3, '0', STR_PAD_LEFT);
    }

    private function toHcm(RecruitmentApplicant $applicant): array
    {
        return [
            'id' => $applicant->id,
            'code' => $applicant->code,
            'name' => $applicant->account?->name ?? $applicant->name,
            'vacancy' => $applicant->vacancy?->code,
            'vacancy_title' => $applicant->vacancy?->title,
            'email' => $applicant->account?->email ?? $applicant->email,
            'phone' => $applicant->phone,
            'source' => $applicant->source,
            'score' => (int) $applicant->score,
            'applied' => $applicant->applied_at?->format('Y-m-d'),
            'applied_at' => $applicant->applied_at?->toIso8601String(),
            'stage' => $applicant->stage,
            'status' => $applicant->status,
            'documents' => $applicant->documents->map(fn ($doc) => [
                'id' => $doc->id,
                'type' => $doc->type,
                'name' => $doc->original_name,
                'mime' => $doc->mime,
                'size' => (int) $doc->size,
                'view_url' => '/api/applicant-documents/' . $doc->id . '/view',
                'download_url' => '/api/applicant-documents/' . $doc->id . '/download',
            ])->values(),
            'photo_url' => $applicant->account?->profile?->photo_path
                ? '/api/applicant-photos/' . $applicant->account->id . '/view'
                : null,
            'profile_documents' => $applicant->account?->documents->map(fn ($doc) => [
                'id' => $doc->id,
                'type' => $doc->type,
                'name' => $doc->original_name,
                'mime' => $doc->mime,
                'size' => (int) $doc->size,
                'view_url' => '/api/applicant-profile-documents/' . $doc->id . '/view',
                'download_url' => '/api/applicant-profile-documents/' . $doc->id . '/download',
            ])->values() ?? [],
        ];
    }

    public function viewDocument(ApplicantDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->response($document->path);
    }

    public function downloadDocument(ApplicantDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->download($document->path, $document->original_name);
    }

    public function viewProfileDocument(ApplicantProfileDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->response($document->path);
    }

    public function downloadProfileDocument(ApplicantProfileDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->download($document->path, $document->original_name);
    }

    public function viewPhoto(ApplicantAccount $account)
    {
        $path = $account->profile?->photo_path;

        abort_unless($path && Storage::disk('local')->exists($path), 404, 'Foto tidak ditemukan.');

        return Storage::disk('local')->response($path);
    }
}
