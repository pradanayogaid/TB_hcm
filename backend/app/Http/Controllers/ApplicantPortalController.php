<?php

namespace App\Http\Controllers;

use App\Models\ApplicantAccount;
use App\Models\ApplicantProfile;
use App\Models\ApplicantProfileDocument;
use App\Models\OfferingLetter;
use App\Models\RecruitmentApplicant;
use App\Models\RecruitmentVacancy;
use App\Support\ApplicantDocuments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ApplicantPortalController extends Controller
{
    private const STAGES = [
        'Screening', 'Interview',
        'Offering', 'Diterima', 'Ditolak',
    ];

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:applicant_accounts,email'],
            'phone' => ['required', 'string', 'max:50'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'privacy' => ['accepted'],
        ], [
            'email.unique' => 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'privacy.accepted' => 'Setujui kebijakan privasi terlebih dahulu.',
        ]);

        $account = DB::transaction(function () use ($data) {
            $account = ApplicantAccount::create([
                'name' => trim($data['name']),
                'email' => strtolower(trim($data['email'])),
                'password' => $data['password'],
                'is_active' => true,
            ]);

            $account->profile()->create([
                'phone' => $data['phone'],
            ]);

            return $account;
        });

        $token = $account->createToken('applicant-portal')->plainTextToken;

        return response()->json([
            'message' => 'Registrasi berhasil.',
            'token' => $token,
            'user' => $this->accountData($account->load('profile')),
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $account = ApplicantAccount::where(
            'email',
            strtolower(trim($data['email']))
        )->first();

        if (!$account || !Hash::check($data['password'], $account->password)) {
            return response()->json([
                'message' => 'Email atau password tidak sesuai.',
            ], 422);
        }

        if (!$account->is_active) {
            return response()->json([
                'message' => 'Akun tidak aktif.',
            ], 403);
        }

        $token = $account->createToken('applicant-portal')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => $this->accountData($account->load('profile')),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    public function me(Request $request)
    {
        return response()->json(
            $this->accountData(
                $request->user()->load('profile')
            )
        );
    }

    public function profile(Request $request)
    {
        return response()->json(
            $this->accountData(
                $request->user()->load('profile')
            )
        );
    }

    public function updateProfile(Request $request)
    {
        $data = $request->validate(array_merge([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'dob' => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'edu' => ['sometimes', 'nullable', Rule::in(['SMA/SMK', 'D3', 'S1', 'S2'])],
            'school' => ['sometimes', 'nullable', 'string', 'max:255'],
            'major' => ['sometimes', 'nullable', 'string', 'max:255'],
            'cert' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'exp' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'photo' => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png', 'max:2048'],
            'cv' => ['sometimes', 'nullable', 'file', 'mimes:pdf,doc,docx', 'max:2048'],
        ], ApplicantDocuments::rules()));

        ApplicantDocuments::assertNames($request->file('documents', []));

        $account = $request->user();
        $profile = $account->profile()->firstOrCreate([]);

        if (array_key_exists('name', $data)) {
            $account->name = $data['name'];
            $account->save();
            $account->applications()->update(['name' => $account->name]);
        }

        unset($data['name']);

        $oldCv = $profile->cv_path;

        if ($request->hasFile('cv')) {
            $file = $request->file('cv');
            $path = $file->storeAs(
                'applicant-cv/' . $account->id,
                Str::uuid() . '.' . strtolower($file->getClientOriginalExtension()),
                'local'
            );

            if (!$path) {
                return response()->json([
                    'message' => 'CV gagal disimpan.',
                ], 500);
            }

            $data['cv_path'] = $path;
            $data['cv_original_name'] = $file->getClientOriginalName();
            $data['cv_mime_type'] = $file->getMimeType();
            $data['cv_size'] = $file->getSize();
        }

        $oldPhoto = $profile->photo_path;

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $data['photo_path'] = $file->storeAs(
                'applicant-photos/' . $account->id,
                Str::uuid() . '.' . strtolower($file->getClientOriginalExtension()),
                'local'
            );
        }

        unset($data['cv'], $data['photo']);
        $profile->fill($data);
        $profile->save();

        if ($request->hasFile('photo') && $oldPhoto && $oldPhoto !== $profile->photo_path) {
            Storage::disk('local')->delete($oldPhoto);
        }

        if ($request->hasFile('cv') && $oldCv && $oldCv !== $profile->cv_path) {
            Storage::disk('local')->delete($oldCv);
        }

        $docs = ApplicantDocuments::storeForAccount($account, $request->file('documents', []));
        $cvDoc = collect($docs)->firstWhere('type', 'CV');

        if ($cvDoc) {
            if ($oldCv && $oldCv !== $cvDoc->path && Storage::disk('local')->exists($oldCv)) {
                Storage::disk('local')->delete($oldCv);
            }

            $profile->forceFill([
                'cv_path' => $cvDoc->path,
                'cv_original_name' => $cvDoc->original_name,
                'cv_mime_type' => $cvDoc->mime,
                'cv_size' => $cvDoc->size,
            ])->save();
        }

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => $this->accountData($account->fresh()->load('profile')),
        ]);
    }

    public function downloadCv(Request $request)
    {
        $profile = $request->user()->profile;

        abort_unless(
            $profile && $profile->cv_path
            && Storage::disk('local')->exists($profile->cv_path),
            404,
            'CV belum tersedia.'
        );

        return Storage::disk('local')->download(
            $profile->cv_path,
            $profile->cv_original_name ?: 'CV'
        );
    }

    public function profilePhoto(Request $request)
    {
        $profile = $request->user()->profile;

        abort_unless(
            $profile && $profile->photo_path
            && Storage::disk('local')->exists($profile->photo_path),
            404,
            'Foto profil belum tersedia.'
        );

        return Storage::disk('local')->response($profile->photo_path);
    }

    public function profileDocument(Request $request, ApplicantProfileDocument $document)
    {
        abort_unless(
            $document->applicant_account_id === $request->user()->id,
            403,
            'Dokumen ini bukan milik akun kamu.'
        );

        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->response($document->path);
    }

    public function apply(Request $request)
    {
        $data = $request->validate(array_merge([
            'vacancy_code' => ['required', 'string', 'exists:recruitment_vacancies,code'],
        ], ApplicantDocuments::rules()));

        ApplicantDocuments::assertNames($request->file('documents', []));

        $account = $request->user();
        $profile = $account->profile;

        abort_unless($profile, 422, 'Lengkapi profil sebelum mengirim lamaran.');

        $required = [
            'phone', 'dob', 'city', 'edu',
            'school', 'major', 'exp', 'cv_path',
        ];

        $missing = collect($required)
            ->filter(fn ($field) => blank($profile->{$field}))
            ->values();

        if ($missing->isNotEmpty()) {
            return response()->json([
                'message' => 'Profil belum lengkap. Lengkapi data dan unggah CV sebelum melamar.',
                'missing_fields' => $missing,
            ], 422);
        }

        $applicant = DB::transaction(function () use ($account, $profile, $data) {
            $vacancy = RecruitmentVacancy::where('code', $data['vacancy_code'])
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $vacancy->visibility === 'Published'
                && $vacancy->status === 'Dibuka'
                && $vacancy->closing_at
                && $vacancy->closing_at->toDateString() >= today()->toDateString(),
                422,
                'Lowongan sudah tidak menerima lamaran.'
            );

            $alreadyApplied = RecruitmentApplicant::where(
                'applicant_account_id',
                $account->id
            )->where('vacancy_id', $vacancy->id)->exists();

            abort_unless(
                !$alreadyApplied,
                422,
                'Kamu sudah mengirim lamaran untuk lowongan ini.'
            );

            $applicant = RecruitmentApplicant::create([
                'code' => $this->nextCode(),
                'vacancy_id' => $vacancy->id,
                'applicant_account_id' => $account->id,
                'name' => $account->name,
                'email' => $account->email,
                'phone' => $profile->phone,
                'source' => 'Portal Karier',
                'score' => 0,
                'stage' => 'Screening',
                'status' => 'Proses',
                'applied_at' => now(),
            ]);

            $vacancy->increment('applicants');

            return $applicant;
        });

        ApplicantDocuments::store($applicant, $request->file('documents', []));

        return response()->json([
            'message' => 'Lamaran berhasil dikirim.',
            'application' => $this->applicationData(
                $applicant->load('vacancy')
            ),
        ], 201);
    }

    public function applications(Request $request)
    {
        $rows = $request->user()->applications()
            ->with('vacancy')
            ->orderByDesc('applied_at')
            ->get()
            ->map(fn ($row) => $this->applicationData($row));

        return response()->json($rows);
    }

    private function accountData(ApplicantAccount $account): array
    {
        $profile = $account->profile;

        return [
            'id' => $account->id,
            'name' => $account->name,
            'email' => $account->email,
            'profile' => $profile ? [
                'phone' => $profile->phone,
                'dob' => $profile->dob?->format('Y-m-d'),
                'city' => $profile->city,
                'edu' => $profile->edu,
                'school' => $profile->school,
                'major' => $profile->major,
                'cert' => $profile->cert,
                'exp' => $profile->exp,
                'has_cv' => (bool) $profile->cv_path,
                'cv_original_name' => $profile->cv_original_name,
                'has_photo' => (bool) $profile->photo_path,
                'photo_url' => '/api/public/recruitment/profile/photo',
                'documents' => $account->documents->map(fn ($doc) => [
                    'id' => $doc->id,
                    'type' => $doc->type,
                    'name' => $doc->original_name,
                    'mime' => $doc->mime,
                    'size' => (int) $doc->size,
                    'url' => '/api/public/recruitment/profile/documents/' . $doc->id,
                ])->values(),
            ] : null,
        ];
    }

    private function applicationData(RecruitmentApplicant $applicant): array
    {
        return [
            'id' => $applicant->id,
            'code' => $applicant->code,
            'vacancy_code' => $applicant->vacancy?->code,
            'vacancy_title' => $applicant->vacancy?->title,
            'dept' => $applicant->vacancy?->dept,
            'location' => $applicant->vacancy?->location,
            'applied' => $applicant->applied_at?->format('Y-m-d'),
            'stage' => $applicant->stage,
            'status' => $applicant->status,
            'stages' => self::STAGES,
            'offering' => $applicant->offeringLetters()->latest('id')->first()?->toPublic(),
        ];
    }

    private function nextCode(): string
    {
        $year = now()->format('Y');
        $last = RecruitmentApplicant::where('code', 'like', "APL-{$year}-%")
            ->lockForUpdate()
            ->pluck('code')
            ->map(fn ($code) => (int) substr($code, strrpos($code, '-') + 1))
            ->max() ?? 0;

        $number = max(81, $last) + 1;

        return 'APL-' . $year . '-' . str_pad(
            (string) $number,
            3,
            '0',
            STR_PAD_LEFT
        );
    }
}
