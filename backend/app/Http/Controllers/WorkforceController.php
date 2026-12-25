<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Assignment;
use App\Models\Certificate;
use App\Models\Employee;
use App\Models\EmployeeSkill;
use App\Models\LeaveRequest;
use App\Models\ManpowerRequest;
use App\Models\Project;
use App\Models\Skill;
use App\Models\Training;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Project Workforce + Competency & Certification (mengikuti flow HCM Tekber V2.0).
 * Bentuk respons sengaja mengikuti `state` frontend HCM: `emp` dan `project` berisi KODE
 * (EMP-001, PRJ-2026-001), `id` = nomor dokumen (MPR-001), `pk` = id database untuk URL.
 */
class WorkforceController extends Controller
{
    use HandlesApprovalRequests;

    private const KINDS = ['Proyek', 'Produksi', 'Internal'];
    private const PROJECT_STATUS = ['Aktif', 'Selesai', 'Ditunda'];
    private const EXPIRING_DAYS = 90;   // sertifikat "Akan Berakhir" bila sisa <= 90 hari

    public function index(Request $request)
    {
        $me = $this->meOf($request);
        $ids = $this->visibleIds($request, $me, ['admin', 'hrd', 'manajemen']);   // null = semua
        $own = fn ($q) => $q->when($ids !== null, fn ($qq) => $qq->whereIn('employee_id', $ids));

        return [
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->code,
            'projects' => Project::with('manager:id,code,name')->orderBy('code')->get()->map(fn ($p) => $this->rowProject($p))->values(),
            'skillCatalog' => Skill::orderBy('name')->pluck('name'),
            'requests' => $ids === null
                ? ManpowerRequest::with('project:id,code')->orderByDesc('id')->get()->map(fn ($r) => $this->rowRequest($r))->values()
                : [],
            'assignments' => $own(Assignment::with('employee:id,code', 'project:id,code'))->orderByDesc('id')->get()
                ->map(fn ($a) => $this->rowAssignment($a))->values(),
            'skills' => $own(EmployeeSkill::with('employee:id,code', 'skill:id,name'))->orderBy('id')->get()
                ->map(fn ($s) => $this->rowSkill($s))->values(),
            'certificates' => $own(Certificate::with('employee:id,code'))->orderBy('id')->get()
                ->map(fn ($c) => $this->rowCertificate($c))->values(),
            'trainings' => $own(Training::with('employee:id,code'))->orderByDesc('training_date')->get()
                ->map(fn ($t) => $this->rowTraining($t))->values(),
        ];
    }

    // ---------- proyek (referensi) ----------
    public function saveProject(Request $request, ?Project $project = null)
    {
        abort(410, 'Pembuatan dan pengubahan proyek lokal dihentikan. Gunakan layanan proyek eksternal.');

        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('projects', 'code')->ignore($project?->id)],
            'name' => ['required', 'string', 'max:150'],
            'site' => ['nullable', 'string', 'max:100'],
            'kind' => ['required', Rule::in(self::KINDS)],
            'manager' => ['nullable', 'exists:employees,code'],   // kode karyawan
            'status' => ['required', Rule::in(self::PROJECT_STATUS)],
        ]);
        $values = [
            'code' => $data['code'], 'name' => $data['name'], 'site' => $data['site'] ?? null,
            'kind' => $data['kind'], 'status' => $data['status'],
            'manager_id' => ! empty($data['manager']) ? $this->emp($data['manager'])->id : null,
        ];
        if ($project) {
            $project->update($values);
        } else {
            $project = Project::create($values);
        }

        return response()->json($this->rowProject($project->load('manager:id,code,name')), $project->wasRecentlyCreated ? 201 : 200);
    }

    // ---------- kebutuhan personel ----------
    public function storeManpower(Request $request)
    {
        $data = $request->validate([
            'project' => ['required', 'exists:projects,code'],
            'role' => ['required', 'string', 'max:150'],
            'count' => ['required', 'integer', 'between:1,100'],
            'start' => ['required', 'date_format:Y-m-d'],
            'end' => ['required', 'date_format:Y-m-d'],
            'skill' => ['nullable', 'exists:skills,name'],
        ]);
        abort_if($data['end'] < $data['start'], 422, 'Rentang tanggal tidak valid.');

        $row = ManpowerRequest::create([
            'number' => $this->nextNumber(ManpowerRequest::class, 'MPR-'),
            'project_id' => Project::where('code', $data['project'])->value('id'),
            'role' => $data['role'], 'count' => $data['count'],
            'start_date' => $data['start'], 'end_date' => $data['end'],
            'skill' => $data['skill'] ?? null,
        ]);

        return response()->json($this->rowRequest($row->load('project:id,code')), 201);
    }

    public function decideManpower(Request $request, ManpowerRequest $manpowerRequest)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
            'note' => ['nullable', 'string', 'max:300'],
        ]);
        DB::transaction(function () use ($manpowerRequest, $data, $request) {
            $row = ManpowerRequest::whereKey($manpowerRequest->id)->lockForUpdate()->firstOrFail();
            abort_if($row->status !== 'Menunggu', 422, 'Pengajuan sudah diputuskan.');
            $row->update(['status' => $data['status'], 'decision_note' => $data['note'] ?? null, 'decided_by' => $request->user()->id]);
        });

        return response()->noContent();
    }

    // ---------- penugasan ----------
    public function storeAssignment(Request $request)
    {
        $data = $request->validate([
            'emp' => ['required', 'exists:employees,code'],
            'project' => ['required', 'exists:projects,code'],
            'role' => ['required', 'string', 'max:150'],
            'start' => ['required', 'date_format:Y-m-d'],
            'end' => ['required', 'date_format:Y-m-d'],
        ]);
        abort_if($data['end'] < $data['start'], 422, 'Rentang tanggal tidak valid.');
        $employee = $this->emp($data['emp']);
        abort_if($employee->status !== 'Aktif', 422, 'Karyawan tidak aktif.');

        $row = DB::transaction(function () use ($employee, $data) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();   // cegah dua penugasan bersamaan

            abort_if(Assignment::where('employee_id', $employee->id)->where('status', 'Aktif')
                ->whereDate('start_date', '<=', $data['end'])->whereDate('end_date', '>=', $data['start'])->exists(),
                422, 'Penugasan bertabrakan dengan jadwal existing.');
            abort_if(LeaveRequest::where('employee_id', $employee->id)->where('status', 'Disetujui')
                ->whereDate('start_date', '<=', $data['end'])->whereDate('end_date', '>=', $data['start'])->exists(),
                422, 'Penugasan bertabrakan dengan cuti approved.');

            return Assignment::create([
                'number' => $this->nextNumber(Assignment::class, 'ASG-'),
                'employee_id' => $employee->id,
                'project_id' => Project::where('code', $data['project'])->value('id'),
                'role' => $data['role'], 'start_date' => $data['start'], 'end_date' => $data['end'],
            ]);
        });

        return response()->json($this->rowAssignment($row->load('employee:id,code', 'project:id,code')), 201);
    }

    public function finishAssignment(Request $request, Assignment $assignment)
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d']]);
        DB::transaction(function () use ($assignment, $data) {
            $row = Assignment::whereKey($assignment->id)->lockForUpdate()->firstOrFail();
            abort_if($row->status !== 'Aktif', 422, 'Penugasan sudah selesai.');
            abort_if($data['date'] < $row->start_date->format('Y-m-d') || $data['date'] > $row->end_date->format('Y-m-d'),
                422, 'Tanggal penyelesaian di luar rentang penugasan.');
            $row->update(['end_date' => $data['date'], 'status' => 'Selesai']);
        });

        return response()->noContent();
    }

    // ---------- kompetensi ----------
    public function storeSkill(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:100', 'unique:skills,name']]);

        return response()->json(Skill::create($data), 201);
    }

    public function storeEmployeeSkill(Request $request)
    {
        $data = $request->validate([
            'emp' => ['required', 'exists:employees,code'],
            'skill' => ['required', 'exists:skills,name'],
            'level' => ['required', 'integer', 'between:1,4'],
            'verified' => ['nullable', 'string', 'max:300'],
        ]);
        $employee = $this->emp($data['emp']);
        $skill = Skill::where('name', $data['skill'])->firstOrFail();
        abort_if(EmployeeSkill::where('employee_id', $employee->id)->where('skill_id', $skill->id)->exists(),
            422, 'Kompetensi karyawan ini sudah tercatat.');

        $row = EmployeeSkill::create([
            'employee_id' => $employee->id, 'skill_id' => $skill->id, 'level' => $data['level'],
            'verification_note' => $data['verified'] ?? null,
            'verified_by' => ! empty($data['verified']) ? $request->user()->id : null,
        ]);

        return response()->json($this->rowSkill($row->load('employee:id,code', 'skill:id,name')), 201);
    }

    public function updateEmployeeSkill(Request $request, EmployeeSkill $employeeSkill)
    {
        $data = $request->validate([
            'level' => ['required', 'integer', 'between:1,4'],
            'verified' => ['nullable', 'string', 'max:300'],
        ]);
        $employeeSkill->update([
            'level' => $data['level'],
            'verification_note' => $data['verified'] ?? null,
            'verified_by' => ! empty($data['verified']) ? $request->user()->id : null,
        ]);

        return response()->json($this->rowSkill($employeeSkill->load('employee:id,code', 'skill:id,name')));
    }

    // ---------- sertifikat ----------
    public function saveCertificate(Request $request, ?Certificate $certificate = null)
    {
        $data = $request->validate([
            'emp' => [$certificate ? 'nullable' : 'required', 'exists:employees,code'],
            'name' => ['required', 'string', 'max:200'],
            'issuer' => ['required', 'string', 'max:150'],
            'number' => ['required', 'string', 'max:100'],
            'issued' => ['required', 'date_format:Y-m-d'],
            'expiry' => ['nullable', 'date_format:Y-m-d'],
        ]);
        abort_if(! empty($data['expiry']) && $data['expiry'] < $data['issued'], 422, 'Masa berlaku tidak boleh sebelum tanggal terbit.');
        abort_if(Certificate::where('number', $data['number'])->where('issuer', $data['issuer'])
            ->when($certificate, fn ($q) => $q->whereKeyNot($certificate->id))->exists(),
            422, 'Nomor sertifikat dari penerbit ini sudah tercatat.');

        $values = [
            'name' => $data['name'], 'issuer' => $data['issuer'], 'number' => $data['number'],
            'issued_date' => $data['issued'], 'expiry_date' => $data['expiry'] ?? null,
        ];
        if ($certificate) {
            $certificate->update($values);
        } else {
            $certificate = Certificate::create($values + ['employee_id' => $this->emp($data['emp'])->id]);
        }

        return response()->json($this->rowCertificate($certificate->load('employee:id,code')), $certificate->wasRecentlyCreated ? 201 : 200);
    }

    // ---------- pelatihan ----------
    public function storeTraining(Request $request)
    {
        $data = $request->validate([
            'emp' => ['required', 'exists:employees,code'],
            'name' => ['required', 'string', 'max:200'],
            'date' => ['required', 'date_format:Y-m-d'],
            'provider' => ['required', 'string', 'max:150'],
            'hours' => ['required', 'numeric', 'between:0.5,999', 'decimal:0,1'],
        ]);
        $row = Training::create([
            'employee_id' => $this->emp($data['emp'])->id, 'name' => $data['name'],
            'training_date' => $data['date'], 'provider' => $data['provider'], 'hours' => $data['hours'],
        ]);

        return response()->json($this->rowTraining($row->load('employee:id,code')), 201);
    }

    // ---------- bantu ----------
    private function emp(string $code): Employee
    {
        return Employee::where('code', $code)->firstOrFail();
    }

    private function certStatus(Certificate $c): string
    {
        if (! $c->expiry_date) {
            return 'Valid';
        }
        $today = now(self::TZ)->startOfDay();
        $expiry = $c->expiry_date->copy()->startOfDay();
        if ($expiry->lt($today)) {
            return 'Kedaluwarsa';
        }

        return $today->diffInDays($expiry) <= self::EXPIRING_DAYS ? 'Akan Berakhir' : 'Valid';
    }

    private function rowProject(Project $p): array
    {
        return ['pk' => $p->id, 'id' => $p->code, 'name' => $p->name, 'site' => $p->site, 'kind' => $p->kind,
            'manager' => $p->manager?->name, 'manager_code' => $p->manager?->code, 'status' => $p->status];
    }

    private function rowRequest(ManpowerRequest $r): array
    {
        return ['pk' => $r->id, 'id' => $r->number, 'project' => $r->project->code, 'role' => $r->role, 'count' => $r->count,
            'start' => $r->start_date->format('Y-m-d'), 'end' => $r->end_date->format('Y-m-d'),
            'skill' => $r->skill, 'status' => $r->status, 'note' => $r->decision_note];
    }

    private function rowAssignment(Assignment $a): array
    {
        return ['pk' => $a->id, 'id' => $a->number, 'emp' => $a->employee->code, 'project' => $a->project->code,
            'start' => $a->start_date->format('Y-m-d'), 'end' => $a->end_date->format('Y-m-d'),
            'role' => $a->role, 'status' => $a->status];
    }

    private function rowSkill(EmployeeSkill $s): array
    {
        return ['pk' => $s->id, 'id' => 'SK-'.$s->id, 'emp' => $s->employee->code, 'skill' => $s->skill->name,
            'level' => (int) $s->level, 'verified' => $s->verification_note ?? ''];
    }

    private function rowCertificate(Certificate $c): array
    {
        return ['pk' => $c->id, 'id' => 'CERT-'.str_pad($c->id, 3, '0', STR_PAD_LEFT), 'emp' => $c->employee->code,
            'name' => $c->name, 'issuer' => $c->issuer, 'number' => $c->number,
            'issued' => $c->issued_date->format('Y-m-d'), 'expiry' => $c->expiry_date?->format('Y-m-d'),
            'status' => $this->certStatus($c)];
    }

    private function rowTraining(Training $t): array
    {
        return ['pk' => $t->id, 'id' => 'TRN-'.str_pad($t->id, 3, '0', STR_PAD_LEFT), 'emp' => $t->employee->code,
            'name' => $t->name, 'date' => $t->training_date->format('Y-m-d'), 'provider' => $t->provider, 'hours' => $t->hours];
    }
}
