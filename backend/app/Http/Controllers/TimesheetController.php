<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\FollowsHcmRules;
use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Assignment;
use App\Models\Employee;
use App\Models\Overtime;
use App\Models\Project;
use App\Models\Timesheet;
use App\Services\ApprovalService;
use App\Services\ActiveProjectService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TimesheetController extends Controller
{
    use HandlesApprovalRequests, FollowsHcmRules;

    private const FLOW = 'Timesheet';
    // aturan HCM: jam NORMAL per karyawan per hari maksimal 8 (selebihnya lewat pengajuan lembur)
    private const MAX_ENTRY_HOURS = 8;
    private const MAX_DAY_HOURS = 8;
    // jenis timesheet diturunkan dari jenis proyek (menu HCM: Timesheet Proyek / Produksi / Harian)
    private const KIND_TYPE = ['Proyek' => 'Proyek', 'Produksi' => 'Produksi', 'Internal' => 'Harian'];

    public function index(Request $request, ApprovalService $approvals)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);
        $me = $this->meOf($request);
        $ids = $this->visibleIds($request, $me, ['admin', 'hrd', 'manajemen']);

        // bulan terpilih + semua yang masih menunggu (supaya antrean persetujuan tidak hilang antar bulan)
        $rows = Timesheet::with('employee:id,code,name,manager_id', 'steps.decider:id,name')
            ->when($ids, fn ($q) => $q->whereIn('employee_id', $ids))
            ->where(fn ($q) => $q->whereBetween('work_date', [$from, $to])->orWhere('status', 'Menunggu'))
            ->orderByDesc('work_date')->orderByDesc('id')->get();
        $this->markDecidable($rows, $approvals, $request, $me);

        return [
            'month' => substr($from, 0, 7),
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->id,
            'employees' => $this->employeeChoices($request),
            'requests' => $rows,
        ];
    }

    /**
     * Timesheet + lembur dalam BENTUK state HCM (emp = kode karyawan, project = kode proyek, id/no = nomor dokumen).
     * Dipakai lapisan tipis frontend `hcm_ts_api.js`. Pengajuan Dibatalkan tidak ikut.
     * Timesheet lama dengan proyek teks bebas (bukan kode proyek) tidak ikut; jumlahnya di `legacySkipped`.
     */
    public function hcm(Request $request, ApprovalService $approvals, ActiveProjectService $activeProjects)
    {
        $user = $request->user();
        $me = $this->meOf($request);
        $codes = Project::pluck('code')->all();

        $tsIds = $this->visibleIds($request, $me, ['admin', 'hrd', 'manajemen']);
        $otIds = $user->hasHcmPermission('overtime-approval') ? null : collect([$me?->id ?? 0]);

        // Project Manager dapat melihat timesheet karyawan pada proyek yang dikelolanya.
        if ($tsIds !== null && $me) {
            $managedProjects = Project::where('manager_id', $me->id)->pluck('code');

            if ($managedProjects->isNotEmpty()) {
                $projectEmployeeIds = Timesheet::whereIn('project', $managedProjects)
                    ->distinct()
                    ->pluck('employee_id');

                $tsIds = $tsIds->merge($projectEmployeeIds)->unique()->values();
            }
        }

        $tsBase = Timesheet::query()->where('status', '!=', 'Dibatalkan')
            ->when($tsIds, fn ($q) => $q->whereIn('employee_id', $tsIds));
        $skipped = (clone $tsBase)->where(fn ($q) => $q->whereNull('project')->orWhereNotIn('project', $codes))->count();

        $step = function ($r) use ($approvals, $user, $me) {
            $pending = $r->steps->where('status', 'Menunggu')->sortBy('level')->values();

            return [
                'pk' => $r->id, 'status' => $r->status, 'note' => $r->decision_note,
                'pendingLabel' => $r->status === 'Menunggu' ? $pending->first()?->label : null,
                'canDecide' => $r->status === 'Menunggu' && $r->employee_id !== $me?->id
                    && $approvals->actionable($pending, $user, $me?->id, $r->employee, $r) !== null,
            ];
        };

        $projectNames = Project::query()->pluck('name', 'code')->all();
        try {
            foreach ($activeProjects->active() as $project) {
                $projectNames[$project['id']] = $project['name'];
            }
        } catch (\Throwable $exception) {
            report($exception);
        }

        $timesheets = $tsBase->whereIn('project', $codes)
            ->with('employee:id,code,name,manager_id', 'steps')
            ->orderByDesc('work_date')->orderByDesc('id')->get()
            ->map(fn ($r) => [
                'id' => $r->number, 'date' => $r->work_date->toDateString(), 'emp' => $r->employee->code,
                'project' => $r->project, 'activity' => $r->activity, 'hours' => (float) $r->hours,
            ] + $step($r))->values();

        $overtimeRows = Overtime::query()->where('status', '!=', 'Dibatalkan')
            ->when($otIds, fn ($q) => $q->whereIn('employee_id', $otIds))
            ->with('employee:id,code,name,manager_id', 'steps')
            ->orderByDesc('work_date')->orderByDesc('id')->get();

        $overtimeEmployeeIds = $overtimeRows->pluck('employee_id')->unique()->all();
        $employeeShiftIds = $overtimeEmployeeIds
            ? Employee::whereIn('id', $overtimeEmployeeIds)->pluck('shift_id', 'id')
            : collect();
        $attendanceByKey = $overtimeEmployeeIds
            ? DB::table('attendances')->whereIn('employee_id', $overtimeEmployeeIds)
                ->get(['employee_id', 'date', 'clock_out', 'shift_id'])
                ->keyBy(fn ($a) => (int) $a->employee_id.'|'.substr((string) $a->date, 0, 10))
            : collect();
        $shiftEndTimes = DB::table('shifts')->pluck('end_time', 'id');

        $overtimes = $overtimeRows->map(function ($r) use ($attendanceByKey, $employeeShiftIds, $shiftEndTimes, $step, $projectNames) {
            $attendance = $attendanceByKey->get((int) $r->employee_id.'|'.$r->work_date->toDateString());
            $shiftId = $attendance?->shift_id ?: $employeeShiftIds->get((int) $r->employee_id);
            $shiftEnd = $shiftId ? $shiftEndTimes->get($shiftId) : null;
            $score = $r->status === 'Disetujui'
                ? $this->tbOvertimeScoreFromClockOut($attendance?->clock_out, $shiftEnd)
                : 0.0;

            return [
                'no' => $r->number, 'date' => $r->work_date->toDateString(), 'emp' => $r->employee->code,
                'employee_name' => $r->employee->name,
                'project' => $r->project, 'project_name' => $projectNames[$r->project] ?? null,
                'clock_out' => $attendance?->clock_out ?? $r->clock_out,
                'hours' => (float) $r->hours, 'score' => $score,
                'reason' => $r->reason, 'overtime_type' => $r->overtime_type,
            ] + $step($r);
        })->values();

        return [
            'today' => now(self::TZ)->toDateString(), 'me' => $me?->code,
            'timesheets' => $timesheets, 'overtimes' => $overtimes, 'legacySkipped' => $skipped,
        ];
    }

    private function tbOvertimeScoreFromClockOut(?string $clockOut, ?string $shiftEnd): float
    {
        if (! $clockOut || ! $shiftEnd) {
            return 0.0;
        }

        $clockOut = substr($clockOut, 0, 5);
        $shiftEnd = substr($shiftEnd, 0, 5);
        if ($clockOut === '00:00') {
            $clockOut = '24:00';
        }
        if ($shiftEnd === '00:00') {
            $shiftEnd = '24:00';
        }

        $validTime = fn (string $time): bool =>
            $time === '24:00' || (bool) preg_match('/^(?:[01]\\d|2[0-3]):[0-5]\\d$/D', $time);
        if (! $validTime($clockOut) || ! $validTime($shiftEnd)) {
            return 0.0;
        }

        [$endHour, $endMinute] = array_map('intval', explode(':', $shiftEnd));
        [$outHour, $outMinute] = array_map('intval', explode(':', $clockOut));
        $shiftMinutes = $endHour * 60 + $endMinute;
        $clockMinutes = $outHour * 60 + $outMinute;

        if ($clockMinutes <= $shiftMinutes) {
            return 0.0;
        }
        if ($clockMinutes < 1200) {
            return 1.0;
        }

        $bucketMinutes = 1200 + intdiv($clockMinutes - 1200, 30) * 30;
        $bucket = sprintf('%02d:%02d', intdiv($bucketMinutes, 60), $bucketMinutes % 60);
        $scores = [
            '20:00' => 1.5, '20:30' => 2.0, '21:00' => 2.5,
            '21:30' => 3.0, '22:00' => 3.5, '22:30' => 4.0,
            '23:00' => 4.5, '23:30' => 5.0, '24:00' => 5.5,
        ];

        return $scores[$bucket] ?? 0.0;
    }

    public function store(Request $request, ApprovalService $approvals)
    {
        $data = $request->validate([
            'employee_id' => ['nullable', 'exists:employees,id'],
            'emp' => ['nullable', 'string', 'max:30'],                 // kode karyawan gaya HCM (EMP-001)
            'work_date' => ['required', 'date_format:Y-m-d'],
            'project' => ['required', 'string', 'max:100'],            // KODE proyek (PRJ-2026-001)
            'activity' => ['required', 'string', 'max:500'],
            'hours' => ['required', 'numeric', 'between:0.5,'.self::MAX_ENTRY_HOURS, 'multiple_of:0.5'],
        ], array_fill_keys(
            ['hours.required', 'hours.numeric', 'hours.between', 'hours.multiple_of'],
            'Jam kerja harus 0,5 sampai '.self::MAX_ENTRY_HOURS.' dengan kelipatan 0,5.'
        ));
        $me = $this->meOf($request);
        $employeeId = $this->employeeIdFromCode($data['emp'] ?? null, isset($data['employee_id']) ? (int) $data['employee_id'] : null);
        $employee = $this->targetEmployee($request, (int) ($employeeId ?? 0), $me);

        $date = $this->day($data['work_date']);
        $ymd = $date->toDateString();

        // urutan pemeriksaan sama dengan form HCM
        $project = Project::where('code', $data['project'])->where('status', 'Aktif')->first();
        abort_unless($project, 422, 'Proyek tidak aktif.');
        if ($project->kind !== 'Internal') {
            $assigned = Assignment::where('employee_id', $employee->id)->where('project_id', $project->id)
                ->where('status', 'Aktif')->whereDate('start_date', '<=', $ymd)->whereDate('end_date', '>=', $ymd)->exists();
            abort_unless($assigned, 422, 'Personel belum ditugaskan pada proyek ini.');
        }

        $row = DB::transaction(function () use ($employee, $data, $date, $ymd, $project, $approvals) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();   // cegah dua pengajuan bersamaan

            $sum = (float) Timesheet::where('employee_id', $employee->id)->whereDate('work_date', $ymd)
                ->whereNotIn('status', ['Ditolak', 'Dibatalkan'])->sum('hours');
            abort_if(round($sum + (float) $data['hours'], 1) > self::MAX_DAY_HOURS, 422,
                'Total jam normal melebihi '.self::MAX_DAY_HOURS.' jam per hari; gunakan pengajuan lembur terpisah.');

            abort_if($this->periodLocked($ymd), 422, 'Periode payroll sudah memiliki snapshot.');

            $row = Timesheet::create([
                'number' => $this->nextNumber(Timesheet::class, 'TS-'.$date->year.'-'),
                'employee_id' => $employee->id,
                'work_date' => $ymd,
                'type' => self::KIND_TYPE[$project->kind] ?? 'Proyek',
                'project' => $project->code,
                'activity' => $data['activity'],
                'hours' => $data['hours'],
                'current_level' => 1,
            ]);
            $approvals->start($row, $employee, self::FLOW);

            return $row;
        });

        return response()->json($row->load('employee:id,code,name,manager_id', 'steps'), 201);
    }

    public function decide(Request $request, Timesheet $timesheet, ApprovalService $approvals)
    {
        abort_if($this->periodLocked($timesheet->work_date->toDateString()), 422, 'Periode payroll terkunci.');
        $this->decideRequest($request, $timesheet, $approvals, self::FLOW);

        return response()->noContent();
    }

    public function cancel(Request $request, Timesheet $timesheet)
    {
        $this->cancelRequest($request, $timesheet);

        return response()->noContent();
    }
}
