<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Holiday;
use App\Models\LeaveBalance;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class LeaveController extends Controller
{
    private const TZ = 'Asia/Jakarta';
    private const DEFAULT_QUOTA = 12;    // kuota cuti tahunan; Magang = 0

    public function index(Request $request, ApprovalService $approvals)
    {
        $year = (int) ($request->validate(['year' => ['nullable', 'integer', 'between:2020,2100']])['year'] ?? now(self::TZ)->year);
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->first();
        $all = in_array($user->role, ['admin', 'hrd', 'manajemen'], true);
        // karyawan hanya melihat diri sendiri dan bawahan langsung
        $ids = $all ? null : Employee::where('id', $me?->id)->orWhere('manager_id', $me?->id ?? 0)->pluck('id');

        $requests = LeaveRequest::with('employee:id,code,name,manager_id', 'type:id,name', 'steps.decider:id,name')
            ->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids))
            ->whereDate('start_date', '<=', "$year-12-31")->whereDate('end_date', '>=', "$year-01-01")
            ->orderByDesc('id')->get();

        // tandai langkah yang sedang menunggu dan apakah pengguna ini boleh memutuskannya
        $requests->each(function ($r) use ($approvals, $user, $me) {
            $pending = $r->steps->where('status', 'Menunggu')->sortBy('level')->values();
            $r->setAttribute('pending_label', $pending->first()?->label);
            $r->setAttribute('can_decide', $r->status === 'Menunggu' && $r->employee_id !== $me?->id
                && $approvals->actionable($pending, $user, $me?->id, $r->employee) !== null);
        });

        $sums = LeaveRequest::join('leave_types', 'leave_types.id', '=', 'leave_requests.leave_type_id')
            ->where('leave_types.deducts_balance', true)
            ->whereIn('leave_requests.status', ['Disetujui', 'Menunggu'])
            ->whereYear('leave_requests.start_date', $year)
            ->selectRaw('leave_requests.employee_id, leave_requests.status, sum(leave_requests.days) as total')
            ->groupBy('leave_requests.employee_id', 'leave_requests.status')->get()
            ->groupBy('employee_id');
        $quotas = LeaveBalance::where('year', $year)->pluck('quota', 'employee_id');

        $balances = Employee::where('status', 'Aktif')->when(! $all, fn ($q) => $q->whereIn('id', $ids))
            ->orderBy('code')->get(['id', 'code', 'name', 'employment_type', 'join_date'])
            ->map(function ($e) use ($sums, $quotas) {
                $rows = $sums->get($e->id, collect());
                $quota = $this->hasCompletedProbation($e) ? ($quotas[$e->id] ?? $this->defaultQuota($e)) : 0;
                $used = (int) $rows->firstWhere('status', 'Disetujui')?->total;
                $pending = (int) $rows->firstWhere('status', 'Menunggu')?->total;
                $remaining = max(0, $quota - $used - $pending);

                return ['employee_id' => $e->id, 'code' => $e->code, 'name' => $e->name, 'quota' => $quota,
                    'used' => $used, 'pending' => $pending, 'remaining' => $remaining];
            });

        return [
            'year' => $year,
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->id,
            'types' => LeaveType::orderBy('id')->get(),
            'holidays' => Holiday::orderBy('date')->get(),
            'requests' => $requests,
            'balances' => $balances,
        ];
    }

    /**
     * Data cuti dalam BENTUK state HCM (emp = kode karyawan, type = nama jenis, no = nomor dokumen).
     * Dipakai lapisan tipis frontend `hcm_leave_api.js`. Pengajuan Dibatalkan tidak ikut.
     */
    public function hcm(Request $request, ApprovalService $approvals)
    {
        $year = (int) now(self::TZ)->year;
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->first();
        $all = in_array($user->role, ['admin', 'hrd', 'manajemen'], true);
        $ids = $all ? null : Employee::where('id', $me?->id)->orWhere('manager_id', $me?->id ?? 0)->pluck('id');

        $leaves = LeaveRequest::with('employee:id,code,name,manager_id', 'type:id,name', 'steps')
            ->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids))
            ->where('status', '!=', 'Dibatalkan')
            ->whereDate('start_date', '<=', "$year-12-31")->whereDate('end_date', '>=', "$year-01-01")
            ->orderByDesc('id')->get()
            ->map(function ($r) use ($approvals, $user, $me) {
                $pending = $r->steps->where('status', 'Menunggu')->sortBy('level')->values();

                return [
                    'no' => $r->number, 'pk' => $r->id, 'emp' => $r->employee->code, 'type' => $r->type->name,
                    'start' => $r->start_date->toDateString(), 'end' => $r->end_date->toDateString(), 'days' => (int) $r->days,
                    'reason' => $r->reason, 'requested' => $r->created_at->copy()->timezone(self::TZ)->format('Y-m-d H:i:s'),
                    'documentName' => $r->document_path ? $r->document_original_name : null,
                    'status' => $r->status, 'note' => $r->decision_note,
                    'pendingLabel' => $r->status === 'Menunggu' ? $pending->first()?->label : null,
                    'canDecide' => $r->status === 'Menunggu' && $r->employee_id !== $me?->id
                        && $approvals->actionable($pending, $user, $me?->id, $r->employee) !== null,
                ];
            })->values();

        $sums = LeaveRequest::join('leave_types', 'leave_types.id', '=', 'leave_requests.leave_type_id')
            ->where('leave_types.deducts_balance', true)
            ->whereIn('leave_requests.status', ['Disetujui', 'Menunggu'])
            ->whereYear('leave_requests.start_date', $year)
            ->selectRaw('leave_requests.employee_id, leave_requests.status, sum(leave_requests.days) as total')
            ->groupBy('leave_requests.employee_id', 'leave_requests.status')->get()
            ->groupBy('employee_id');
        $quotas = LeaveBalance::where('year', $year)->pluck('quota', 'employee_id');

        $balances = Employee::where('status', 'Aktif')->when(! $all, fn ($q) => $q->whereIn('id', $ids))
            ->orderBy('code')->get(['id', 'code', 'employment_type', 'join_date'])
            ->map(function ($e) use ($sums, $quotas) {
                $rows = $sums->get($e->id, collect());
                $quota = $this->hasCompletedProbation($e) ? (int) ($quotas[$e->id] ?? $this->defaultQuota($e)) : 0;
                $used = (int) $rows->firstWhere('status', 'Disetujui')?->total;
                $pending = (int) $rows->firstWhere('status', 'Menunggu')?->total;

                return ['emp' => $e->code, 'quota' => $quota, 'used' => $used, 'pending' => $pending,
                    'remaining' => max(0, $quota - $used - $pending)];
            })->values();

        $leaveTypes = LeaveType::orderBy('id')->get()->map(fn ($t) => [
            'pk' => $t->id, 'name' => $t->name,
            'duration' => $t->duration_note ?: ($t->max_days ? "Maks. {$t->max_days} hari" : '-'),
            'paid' => $t->paid ? 'Berbayar' : 'Tidak berbayar', 'doc' => $t->doc_requirement ?: '-',
            'status' => $t->status, 'deducts' => (bool) $t->deducts_balance,
            'calendar' => (bool) $t->calendar_days, 'maxDays' => $t->max_days,
        ])->values();

        $holidays = Holiday::orderBy('date')->get()->map(fn ($h) => [
            'pk' => $h->id, 'date' => $h->date->toDateString(), 'name' => $h->name, 'type' => $h->type, 'status' => $h->status,
        ])->values();

        return [
            'year' => $year, 'today' => now(self::TZ)->toDateString(), 'me' => $me?->code,
            'leaves' => $leaves, 'balances' => $balances, 'leaveTypes' => $leaveTypes, 'holidays' => $holidays,
        ];
    }

    public function store(Request $request, ApprovalService $approvals)
    {
        $documentRules = ['file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'];
        $data = $request->validate([
            'employee_id' => ['nullable', 'exists:employees,id'],
            'emp' => ['nullable', 'string', 'max:30'],              // kode karyawan gaya HCM (EMP-001)
            'leave_type_id' => ['nullable', 'exists:leave_types,id', 'required_without:type'],
            'type' => ['nullable', 'string', 'max:100', 'required_without:leave_type_id'],   // nama jenis gaya HCM
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'reason' => ['required', 'string', 'max:500'],
            'document' => ['nullable', ...$documentRules],
        ]);

        if (empty($data['employee_id']) && ! empty($data['emp'])) {
            $data['employee_id'] = Employee::where('code', $data['emp'])->value('id');
            abort_unless($data['employee_id'], 422, 'Karyawan tidak ditemukan.');
        }
        if (empty($data['leave_type_id'])) {
            $data['leave_type_id'] = LeaveType::where('name', $data['type'])->value('id');
            abort_unless($data['leave_type_id'], 422, 'Jenis cuti tidak ditemukan.');
        }

        $user = $request->user();
        $canRequestForOthers = $user->role === 'hrd';
        $me = Employee::where('user_id', $user->id)->first();
        if (! empty($data['employee_id']) && (int) $data['employee_id'] !== $me?->id) {
            abort_unless($canRequestForOthers, 403, 'Hanya HRD yang bisa mengajukan untuk karyawan lain.');
            $employee = Employee::findOrFail($data['employee_id']);
        } else {
            abort_unless($me, 422, 'Akun ini tidak terhubung ke data karyawan.');
            $employee = $me;
        }

        $type = LeaveType::where('status', 'Aktif')->find($data['leave_type_id']);
        abort_unless($type, 422, 'Jenis cuti tidak aktif.');
        if ($this->requiresDocument($type)) {
            $request->validate(['document' => ['required', ...$documentRules]]);
        }
        if ($type->deducts_balance) {
            abort_unless($this->hasCompletedProbation($employee), 422,
                'Pengajuan cuti yang memotong saldo hanya dapat dibuat setelah masa kerja 3 bulan.');
        }

        $start = Carbon::parse($data['start_date']);
        $end = Carbon::parse($data['end_date']);
        $days = $this->countDays($start, $end, $type->calendar_days);

        abort_if($days < 1, 422, 'Tidak ada hari kerja pada rentang ini.');
        abort_if($type->max_days && $days > $type->max_days, 422, "Maksimal {$type->max_days} hari untuk {$type->name}.");

        $document = $request->file('document');
        $mimeType = $document?->getMimeType();
        $extension = match ($mimeType) {
            'application/pdf' => 'pdf',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => null,
        };
        abort_unless($document === null || $extension !== null, 422, 'Dokumen harus berupa PDF atau gambar JPG, PNG, atau WEBP.');

        $documentPath = $document?->storeAs('leave-documents', Str::uuid().'.'.$extension, 'local');
        abort_unless($document === null || $documentPath, 500, 'Dokumen cuti gagal disimpan.');

        try {
            $leave = DB::transaction(function () use ($employee, $type, $data, $start, $days, $approvals, $document, $documentPath, $mimeType) {
                // kunci baris karyawan agar dua pengajuan bersamaan tidak lolos bersama
                Employee::whereKey($employee->id)->lockForUpdate()->first();

                $overlap = LeaveRequest::where('employee_id', $employee->id)->whereIn('status', ['Menunggu', 'Disetujui'])
                    ->whereDate('start_date', '<=', $data['end_date'])->whereDate('end_date', '>=', $data['start_date'])->exists();
                abort_if($overlap, 422, 'Tanggal bertabrakan dengan pengajuan cuti lain.');

                if ($type->deducts_balance) {
                    $remaining = $this->remaining($employee, $start->year, true);
                    abort_if($days > $remaining, 422, 'Saldo cuti tahunan tidak mencukupi.');
                }

                $leave = LeaveRequest::create([
                    'number' => $this->nextNumber($start->year),
                    'employee_id' => $employee->id,
                    'leave_type_id' => $type->id,
                    'start_date' => $data['start_date'],
                    'end_date' => $data['end_date'],
                    'days' => $days,
                    'reason' => $data['reason'],
                    'document_path' => $documentPath,
                    'document_original_name' => $document?->getClientOriginalName(),
                    'document_mime_type' => $mimeType,
                    'current_level' => 1,
                ]);
                $approvals->start($leave, $employee, ApprovalService::LEAVE);

                return $leave;
            });
        } catch (\Throwable $exception) {
            if ($documentPath) {
                Storage::disk('local')->delete($documentPath);
            }

            throw $exception;
        }

        return response()->json($leave->load('employee:id,code,name,manager_id', 'type:id,name', 'steps'), 201);
    }

    public function viewDocument(Request $request, LeaveRequest $leave)
    {
        $user = $request->user();
        $employeeId = Employee::where('user_id', $user->id)->value('id');
        $canViewAll = in_array($user->role, ['admin', 'hrd', 'manajemen'], true);
        $canViewOwnOrDirectReport = $employeeId !== null && (
            (int) $leave->employee_id === (int) $employeeId
            || Employee::whereKey($leave->employee_id)->where('manager_id', $employeeId)->exists()
        );
        abort_unless($canViewAll || $canViewOwnOrDirectReport, 403, 'Tidak punya akses ke dokumen cuti ini.');
        abort_unless($leave->document_path && Storage::disk('local')->exists($leave->document_path), 404, 'Dokumen cuti tidak ditemukan.');

        return Storage::disk('local')->response($leave->document_path, null, [
            'Content-Type' => $leave->document_mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function decide(Request $request, LeaveRequest $leave, ApprovalService $approvals)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
            'note' => ['nullable', 'string', 'max:300'],
        ]);
        $user = $request->user();
        $meId = Employee::where('user_id', $user->id)->value('id');

        DB::transaction(function () use ($leave, $data, $user, $meId, $approvals) {
            $leave = LeaveRequest::whereKey($leave->id)->lockForUpdate()->firstOrFail();
            $employee = $leave->employee;

            abort_if($employee->id === $meId, 403, 'Tidak bisa memutuskan pengajuan sendiri.');
            abort_if($leave->status !== 'Menunggu', 422, 'Pengajuan sudah diputuskan.');

            $result = $approvals->decide($leave, $employee, $user, $meId, $data['status'] === 'Disetujui', $data['note'] ?? null, ApprovalService::LEAVE);

            $leave->decision_note = $data['note'] ?? $leave->decision_note;
            if ($result === 'rejected') {
                $leave->status = 'Ditolak';
            } elseif ($result === 'approved') {
                // langkah terakhir selesai: cek saldo lalu finalkan (gagal = seluruh keputusan dibatalkan)
                if ($leave->type->deducts_balance) {
                    $quota = $this->quotaFor($employee, $leave->start_date->year);
                    $used = $this->sumDays($employee->id, $leave->start_date->year, 'Disetujui');
                    abort_if($leave->days > $quota - $used, 422, 'Saldo cuti tidak cukup untuk disetujui.');
                }
                $leave->status = 'Disetujui';
            }
            $leave->save();
        });

        return response()->noContent();
    }

    public function cancel(Request $request, LeaveRequest $leave)
    {
        $user = $request->user();
        $meId = Employee::where('user_id', $user->id)->value('id');
        abort_unless(in_array($user->role, ['admin', 'hrd'], true) || $leave->employee_id === $meId, 403, 'Bukan pengajuan Anda.');
        abort_if($leave->status !== 'Menunggu', 422, 'Hanya pengajuan yang menunggu yang bisa dibatalkan.');
        $leave->update(['status' => 'Dibatalkan']);
        $leave->steps()->where('status', 'Menunggu')->update(['status' => 'Dibatalkan']);

        return response()->noContent();
    }

    public function saveType(Request $request, ?LeaveType $leaveType = null)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('leave_types', 'name')->ignore($leaveType?->id)],
            'max_days' => ['nullable', 'integer', 'between:1,365'],
            'duration_note' => ['nullable', 'string', 'max:100'],
            'paid' => ['required', 'boolean'],
            'doc_requirement' => ['nullable', 'string', 'max:100'],
            'deducts_balance' => ['required', 'boolean'],
            'calendar_days' => ['required', 'boolean'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ]);
        $leaveType ? $leaveType->update($data) : LeaveType::create($data);

        return response()->noContent();
    }

    public function saveHoliday(Request $request, ?Holiday $holiday = null)
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d', Rule::unique('holidays', 'date')->ignore($holiday?->id)],
            'name' => ['required', 'string', 'max:150'],
            'type' => ['required', Rule::in(['Libur Nasional', 'Cuti Bersama', 'Khusus'])],
            'status' => ['required', Rule::in(['Aktif', 'Draft'])],
        ]);
        $holiday ? $holiday->update($data) : Holiday::create($data);

        return response()->noContent();
    }

    public function deleteHoliday(Holiday $holiday)
    {
        $holiday->delete();

        return response()->noContent();
    }

    public function saveBalance(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'year' => ['required', 'integer', 'between:2020,2100'],
            'quota' => ['required', 'integer', 'between:0,60'],
        ]);
        LeaveBalance::updateOrCreate(Arr::only($data, ['employee_id', 'year']), ['quota' => $data['quota']]);

        return response()->noContent();
    }

    private function requiresDocument(LeaveType $type): bool
    {
        $requirement = mb_strtolower(trim((string) $type->doc_requirement));

        return $requirement !== '' && ! in_array($requirement, ['-', 'tidak wajib', 'opsional', 'optional', 'tidak ada'], true);
    }

    private function defaultQuota(Employee $e): int
    {
        return $e->employment_type === 'Magang' || ! $this->hasCompletedProbation($e)
            ? 0
            : self::DEFAULT_QUOTA;
    }

    private function quotaFor(Employee $e, int $year): int
    {
        if (! $this->hasCompletedProbation($e)) {
            return 0;
        }

        return LeaveBalance::where('employee_id', $e->id)->where('year', $year)->value('quota') ?? $this->defaultQuota($e);
    }

    private function hasCompletedProbation(Employee $e): bool
    {
        if (! $e->join_date) {
            return false;
        }

        $eligibleDate = $e->join_date->copy()->addMonthsNoOverflow(3)->toDateString();

        return now(self::TZ)->toDateString() >= $eligibleDate;
    }

    private function sumDays(int $employeeId, int $year, string $status): int
    {
        return (int) LeaveRequest::join('leave_types', 'leave_types.id', '=', 'leave_requests.leave_type_id')
            ->where('leave_types.deducts_balance', true)->where('leave_requests.employee_id', $employeeId)
            ->where('leave_requests.status', $status)->whereYear('leave_requests.start_date', $year)->sum('leave_requests.days');
    }

    // sisa saldo; $withPending = ikut kurangi pengajuan yang masih menunggu
    private function remaining(Employee $e, int $year, bool $withPending): int
    {
        return $this->quotaFor($e, $year) - $this->sumDays($e->id, $year, 'Disetujui')
            - ($withPending ? $this->sumDays($e->id, $year, 'Menunggu') : 0);
    }

    // hari kerja (Senin-Jumat, tanpa libur aktif) atau hari kalender
    private function countDays(Carbon $start, Carbon $end, bool $calendar): int
    {
        $holidays = Holiday::where('status', 'Aktif')
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])->get()
            ->map(fn ($h) => $h->date->toDateString())->all();

        $n = 0;
        for ($d = $start->copy(); $d->lte($end); $d->addDay()) {
            if ($calendar || (! $d->isWeekend() && ! in_array($d->toDateString(), $holidays, true))) {
                $n++;
            }
        }

        return $n;
    }

    private function nextNumber(int $year): string
    {
        $prefix = "LV-$year-";
        $last = LeaveRequest::where('number', 'like', $prefix.'%')->orderByDesc('number')->value('number');

        return $prefix.str_pad(($last ? (int) substr($last, -3) : 0) + 1, 3, '0', STR_PAD_LEFT);
    }
}
