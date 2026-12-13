<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Employee;
use App\Models\Timesheet;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TimesheetController extends Controller
{
    use HandlesApprovalRequests;

    private const FLOW = 'Timesheet';
    private const TYPES = ['Harian', 'Proyek', 'Produksi'];
    // blueprint tidak menetapkan batas jam; ini hanya batas kewajaran (1 hari = 24 jam)
    private const MAX_ENTRY_HOURS = 24;   // per entri
    private const MAX_DAY_HOURS = 24;     // total per karyawan per hari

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

    public function store(Request $request, ApprovalService $approvals)
    {
        $data = $request->validate([
            'employee_id' => ['nullable', 'exists:employees,id'],
            'work_date' => ['required', 'date_format:Y-m-d'],
            'type' => ['required', Rule::in(self::TYPES)],
            'project' => ['required_if:type,Proyek', 'nullable', 'string', 'max:100'],
            'activity' => ['required', 'string', 'max:500'],
            'hours' => ['required', 'numeric', 'between:0.5,'.self::MAX_ENTRY_HOURS, 'decimal:0,1'],
        ]);
        $me = $this->meOf($request);
        $employee = $this->targetEmployee($request, (int) ($data['employee_id'] ?? 0), $me);

        $date = $this->day($data['work_date']);
        abort_if($date->gt(now(self::TZ)->startOfDay()), 422, 'Tanggal timesheet tidak boleh di masa depan.');

        $row = DB::transaction(function () use ($employee, $data, $date, $approvals) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();   // cegah dua pengajuan bersamaan

            $sum = (float) Timesheet::where('employee_id', $employee->id)->whereDate('work_date', $data['work_date'])
                ->whereIn('status', ['Menunggu', 'Disetujui'])->sum('hours');
            abort_if($sum + $data['hours'] > self::MAX_DAY_HOURS, 422,
                'Total jam pada tanggal itu melebihi '.self::MAX_DAY_HOURS." jam (sudah tercatat {$sum} jam).");

            $row = Timesheet::create([
                'number' => $this->nextNumber(Timesheet::class, 'TS-'.$date->year.'-'),
                'employee_id' => $employee->id,
                'work_date' => $data['work_date'],
                'type' => $data['type'],
                'project' => $data['project'] ?? null,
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
        $this->decideRequest($request, $timesheet, $approvals, self::FLOW);

        return response()->noContent();
    }

    public function cancel(Request $request, Timesheet $timesheet)
    {
        $this->cancelRequest($request, $timesheet);

        return response()->noContent();
    }
}
