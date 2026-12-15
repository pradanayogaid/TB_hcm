<?php

namespace App\Http\Controllers;

use App\Models\RecruitmentApplicant;
use App\Models\RecruitmentVacancy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class RecruitmentApplicantController extends Controller
{
    private const STAGES = [
        'Screening', 'Interview', 'Test Teknis',
        'Offering', 'Diterima', 'Ditolak',
    ];

    // Daftar kandidat untuk HCM internal.
    public function index()
    {
        return RecruitmentApplicant::with('vacancy')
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
        $data = $request->validate([
            'vacancy_code' => ['required', 'string', 'exists:recruitment_vacancies,code'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'source' => ['nullable', 'string', 'max:100'],
        ]);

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
            'name' => $applicant->name,
            'vacancy' => $applicant->vacancy?->code,
            'vacancy_title' => $applicant->vacancy?->title,
            'email' => $applicant->email,
            'phone' => $applicant->phone,
            'source' => $applicant->source,
            'score' => (int) $applicant->score,
            'applied' => $applicant->applied_at?->format('Y-m-d'),
            'stage' => $applicant->stage,
            'status' => $applicant->status,
        ];
    }
}
