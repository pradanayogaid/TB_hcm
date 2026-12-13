<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Employee;
use App\Models\Overtime;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OvertimeController extends Controller
{
    use HandlesApprovalRequests;

    private const FLOW = 'Lembur';
    // blueprint tidak menetapkan batas jam lembur; ini hanya batas kewajaran per pengajuan (sama dengan form frontend)
    private const MAX_DAY_HOURS = 12;

    public function index(Request $request, ApprovalService $approvals)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);
        $me = $this->meOf($request);
        // Finance ikut melihat semua karena menjadi penyetuju level akhir
        $ids = $this->visibleIds($request, $me, ['admin', 'hrd', 'manajemen', 'finance']);

        $rows = Overtime::with('employee:id,code,name,manager_id', 'steps.decider:id,name')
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
            'hours' => ['required', 'numeric', 'between:0.5,'.self::MAX_DAY_HOURS, 'decimal:0,1'],
            'reason' => ['required', 'string', 'max:500'],
        ]);
        $me = $this->meOf($request);
        $employee = $this->targetEmployee($request, (int) ($data['employee_id'] ?? 0), $me);

        $date = $this->day($data['work_date']);

        $row = DB::transaction(function () use ($employee, $data, $date, $approvals) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();

            $active = Overtime::where('employee_id', $employee->id)->whereIn('status', ['Menunggu', 'Disetujui']);
            abort_if((clone $active)->whereDate('work_date', $data['work_date'])->exists(), 422, 'Sudah ada pengajuan lembur pada tanggal itu.');

            $row = Overtime::create([
                'number' => $this->nextNumber(Overtime::class, 'OT-'.$date->year.'-'),
                'employee_id' => $employee->id,
                'work_date' => $data['work_date'],
                'hours' => $data['hours'],
                'reason' => $data['reason'],
                'current_level' => 1,
            ]);
            $approvals->start($row, $employee, self::FLOW);

            return $row;
        });

        return response()->json($row->load('employee:id,code,name,manager_id', 'steps'), 201);
    }

    public function decide(Request $request, Overtime $overtime, ApprovalService $approvals)
    {
        $this->decideRequest($request, $overtime, $approvals, self::FLOW);

        return response()->noContent();
    }

    public function cancel(Request $request, Overtime $overtime)
    {
        $this->cancelRequest($request, $overtime);

        return response()->noContent();
    }

    // rekap jam lembur yang sudah Disetujui per karyawan, per bulan (bahan input uang lembur di modul gaji nanti)
    public function recap(Request $request)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);

        $rows = Overtime::join('employees', 'employees.id', '=', 'overtimes.employee_id')
            ->where('overtimes.status', 'Disetujui')->whereBetween('overtimes.work_date', [$from, $to])
            ->groupBy('employees.id', 'employees.code', 'employees.name')->orderBy('employees.code')
            ->selectRaw('employees.id as employee_id, employees.code, employees.name, sum(overtimes.hours) as hours, count(*) as total')
            ->get()->map(fn ($r) => ['employee_id' => $r->employee_id, 'code' => $r->code, 'name' => $r->name,
                'hours' => (float) $r->hours, 'total' => (int) $r->total]);

        return ['month' => substr($from, 0, 7), 'total_hours' => $rows->sum('hours'), 'rows' => $rows];
    }
}
