<?php

namespace App\Http\Controllers;

use App\Models\RecruitmentVacancy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class RecruitmentVacancyController extends Controller
{
    public function index()
    {
        return RecruitmentVacancy::orderByDesc('id')->get()->map(
            fn ($vacancy) => $this->toHcm($vacancy)
        );
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['closing_at'] = $data['closing'];
        unset($data['closing']);

        $code = $data['code'] ?? null;
        unset($data['code']);

        if (!$code) {
            $codes = RecruitmentVacancy::where('code', 'like', 'VAC-' . now()->format('Y') . '-%')
                ->pluck('code');

            $next = $codes->map(
                fn ($item) => (int) substr($item, strrpos($item, '-') + 1)
            )->max() + 1;

            $code = 'VAC-' . now()->format('Y') . '-' . str_pad((string) $next, 3, '0', STR_PAD_LEFT);
        }

        $slug = Str::slug($data['title']) . '-' . strtolower($code);
        $published = $data['status'] === 'Dibuka';

        $vacancy = RecruitmentVacancy::create(array_merge($data, [
            'code' => $code,
            'slug' => $slug,
            'opened_at' => now()->toDateString(),
            'applicants' => 0,
            'visibility' => $published ? 'Published' : 'Archived',
            'published_at' => $published ? now() : null,
            'created_by' => $request->user()?->id,
        ]));

        return response()->json($this->toHcm($vacancy), 201);
    }

    public function update(Request $request, RecruitmentVacancy $vacancy)
    {
        $data = $this->validated($request, true);

        if (array_key_exists('closing', $data)) {
            $data['closing_at'] = $data['closing'];
            unset($data['closing']);
        }

        $published = ($data['status'] ?? $vacancy->status) === 'Dibuka';

        $data['visibility'] = $published ? 'Published' : 'Archived';
        $data['published_at'] = $published
            ? ($vacancy->published_at ?? now())
            : null;

        $vacancy->update($data);

        return $this->toHcm($vacancy->fresh());
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'code' => [$partial ? 'sometimes' : 'nullable', 'nullable', 'string', 'max:50', Rule::unique('recruitment_vacancies', 'code')->ignore($request->route('vacancy'))],
            'title' => [$required, 'string', 'max:255'],
            'dept' => [$required, 'string', 'max:255'],
            'type' => [$required, Rule::in(['Full-time', 'Kontrak', 'Magang'])],
            'location' => [$required, 'string', 'max:255'],
            'closing' => [$required, 'date'],
            'status' => [$required, Rule::in(['Dibuka', 'Ditutup'])],
            'summary' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'requirements' => ['nullable', 'string'],
            'benefits' => ['nullable', 'string'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
        ]);
    }

    private function toHcm(RecruitmentVacancy $vacancy): array
    {
        return [
            'id' => $vacancy->id,
            'code' => $vacancy->code,
            'slug' => $vacancy->slug,
            'title' => $vacancy->title,
            'dept' => $vacancy->dept,
            'type' => $vacancy->type,
            'location' => $vacancy->location,
            'opened' => $vacancy->opened_at?->format('Y-m-d'),
            'closing' => $vacancy->closing_at?->format('Y-m-d'),
            'applicants' => (int) $vacancy->applicants,
            'status' => $vacancy->status,
            'summary' => $vacancy->summary,
            'description' => $vacancy->description,
            'requirements' => $vacancy->requirements,
            'benefits' => $vacancy->benefits,
            'meta_title' => $vacancy->meta_title,
            'meta_description' => $vacancy->meta_description,
            'visibility' => $vacancy->visibility,
            'published_at' => $vacancy->published_at?->toISOString(),
        ];
    }
}
