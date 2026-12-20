<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\FollowsHcmRules;
use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Employee;
use App\Models\Overtime;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OvertimeController extends Controller
{
    use HandlesApprovalRequests, FollowsHcmRules;

    private const FLOW = 'Lembur';

    // Aturan HCM: jam lembur bilangan bulat 1-12 per pengajuan.
    private const MAX_HOURS = 12;

    private const OVERTIME_TYPES = [
        'KKB',
        'TB',
        'WAJIB_KKB',
        'WAJIB_TB',
    ];

    public function index(Request $request, ApprovalService $approvals)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);
        $me = $this->meOf($request);

        // Finance ikut melihat semua karena menjadi penyetuju level akhir.
        $ids = $this->visibleIds($request, $me, ['admin', 'hrd', 'manajemen', 'finance']);

        $rows = Overtime::with('employee:id,code,name,manager_id', 'steps.decider:id,name')
            ->when($ids, fn ($q) => $q->whereIn('employee_id', $ids))
            ->where(fn ($q) => $q->whereBetween('work_date', [$from, $to])->orWhere('status', 'Menunggu'))
            ->orderByDesc('work_date')
            ->orderByDesc('id')
            ->get();

        $this->markDecidable($rows, $approvals, $request, $me);

        return [
            'month' => substr($from, 0, 7),
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->id,
            'employees' => $this->employeeChoices($request),
            'requests' => $rows,
        ];
    }

    public function store(Request $request, ApprovalService $approvals)
    {
        $data = $request->validate([
            'employee_id' => ['nullable', 'exists:employees,id'],
            'emp' => ['nullable', 'string', 'max:30'],
            'work_date' => ['required', 'date_format:Y-m-d'],
            'hours' => ['required', 'integer', 'between:1,'.self::MAX_HOURS],
            'overtime_type' => ['required', 'string', 'in:'.implode(',', self::OVERTIME_TYPES)],
            'reason' => ['required', 'string', 'max:500'],
        ], array_fill_keys(
            ['hours.required', 'hours.integer', 'hours.between'],
            'Jam lembur harus bilangan bulat 1 sampai '.self::MAX_HOURS.'.'
        ));

        $me = $this->meOf($request);
        $employeeId = $this->employeeIdFromCode(
            $data['emp'] ?? null,
            isset($data['employee_id']) ? (int) $data['employee_id'] : null
        );

        $employee = $this->targetEmployee($request, (int) ($employeeId ?? 0), $me);
        $date = $this->day($data['work_date']);

        $row = DB::transaction(function () use ($employee, $data, $date, $approvals) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();

            $row = Overtime::create([
                'number' => $this->nextNumber(Overtime::class, 'OT-'.$date->year.'-'),
                'employee_id' => $employee->id,
                'work_date' => $data['work_date'],
                'hours' => $data['hours'],
                'overtime_type' => $data['overtime_type'],
                'reason' => $data['reason'],
                'current_level' => 1,
            ]);

            $approvals->start($row, $employee, self::FLOW);

            return $row;
        });

        return response()->json(
            $row->load('employee:id,code,name,manager_id', 'steps'),
            201
        );
    }

    public function decide(Request $request, Overtime $overtime, ApprovalService $approvals)
    {
        abort_if($this->periodLocked($overtime->work_date->toDateString()), 422, 'Periode payroll terkunci.');
        $this->decideRequest($request, $overtime, $approvals, self::FLOW);

        return response()->noContent();
    }

    public function cancel(Request $request, Overtime $overtime)
    {
        $this->cancelRequest($request, $overtime);

        return response()->noContent();
    }

    // Rekap jam lembur yang sudah Disetujui per karyawan, per bulan.
    public function recap(Request $request)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);

        // Query builder: kolom name milik tabel employees.
        $rows = DB::table('overtimes')
            ->join('employees', 'employees.id', '=', 'overtimes.employee_id')
            ->where('overtimes.status', 'Disetujui')
            ->whereBetween('overtimes.work_date', [$from, $to])
            ->groupBy('employees.id', 'employees.code', 'employees.name')
            ->orderBy('employees.code')
            ->selectRaw('employees.id as employee_id, employees.code, employees.name, sum(overtimes.hours) as hours, count(*) as total')
            ->get()
            ->map(fn ($r) => [
                'employee_id' => $r->employee_id,
                'code' => $r->code,
                'name' => $r->name,
                'hours' => (float) $r->hours,
                'total' => (int) $r->total,
            ]);

        return [
            'month' => substr($from, 0, 7),
            'total_hours' => $rows->sum('hours'),
            'rows' => $rows,
        ];
    }
}
