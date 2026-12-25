<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\FollowsHcmRules;
use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Assignment;
use App\Models\Employee;
use App\Models\Overtime;
use App\Models\Project;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OvertimeController extends Controller
{
    use FollowsHcmRules, HandlesApprovalRequests;

    private const FLOW = 'Lembur';

    private const TB_OVERTIME_HOURS = [
        '20:00' => 1.5,
        '20:30' => 2.0,
        '21:00' => 2.5,
        '21:30' => 3.0,
        '22:00' => 3.5,
        '22:30' => 4.0,
        '23:00' => 4.5,
        '23:30' => 5.0,
        '24:00' => 5.5,
    ];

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
        [$data, $employee, $project, $date] = $this->validatedOvertime($request);
        $row = $this->createOvertime($data, $employee, $project, $date, 'Menunggu', $approvals);

        return response()->json($row->load('employee:id,code,name,manager_id', 'steps'), 201);
    }

    public function storeManual(Request $request)
    {
        abort_unless($request->user()->role === 'hrd', 403, 'Hanya HRD yang dapat menambahkan data lembur.');
        [$data, $employee, $project, $date] = $this->validatedOvertime($request);
        $row = $this->createOvertime($data, $employee, $project, $date, 'Disetujui');

        return response()->json($row->load('employee:id,code,name,manager_id', 'steps'), 201);
    }

    private function validatedOvertime(Request $request): array
    {
        $data = $request->validate([
            'employee_id' => ['nullable', 'exists:employees,id'],
            'emp' => ['nullable', 'string', 'max:30', 'required_without:employee_id'],
            'work_date' => ['required', 'date_format:Y-m-d'],
            'project' => ['required', 'string', 'max:20', 'exists:projects,code'],
            'clock_out' => ['required', Rule::in(array_keys(self::TB_OVERTIME_HOURS))],
            'reason' => ['required', 'string', 'max:500'],
        ]);
        $me = $this->meOf($request);
        $employeeId = $this->employeeIdFromCode($data['emp'] ?? null, isset($data['employee_id']) ? (int) $data['employee_id'] : null);
        $employee = $this->targetEmployee($request, (int) ($employeeId ?? 0), $me);
        $project = Project::where('code', $data['project'])->where('status', 'Aktif')->first();
        abort_unless($project, 422, 'Proyek tidak aktif atau tidak ditemukan.');

        $date = $this->day($data['work_date']);
        abort_if($this->periodLocked($data['work_date']), 422, 'Periode payroll terkunci.');

        if ($project->kind !== 'Internal') {
            $assigned = Assignment::where('employee_id', $employee->id)
                ->where('project_id', $project->id)
                ->where('status', 'Aktif')
                ->whereDate('start_date', '<=', $data['work_date'])
                ->whereDate('end_date', '>=', $data['work_date'])
                ->exists();
            abort_unless($assigned, 422, 'Karyawan belum ditugaskan pada proyek ini.');
        }

        return [$data, $employee, $project, $date];
    }

    private function createOvertime(array $data, Employee $employee, Project $project, $date, string $status, ?ApprovalService $approvals = null): Overtime
    {
        return DB::transaction(function () use ($data, $employee, $project, $date, $status, $approvals) {
            Employee::whereKey($employee->id)->lockForUpdate()->first();

            $row = Overtime::create([
                'number' => $this->nextNumber(Overtime::class, 'OT-'.$date->year.'-'),
                'employee_id' => $employee->id,
                'work_date' => $data['work_date'],
                'project' => $project->code,
                'clock_out' => $data['clock_out'],
                'hours' => self::TB_OVERTIME_HOURS[$data['clock_out']],
                'overtime_type' => 'TB',
                'reason' => $data['reason'],
                'status' => $status,
                'current_level' => $status === 'Menunggu' ? 1 : 0,
            ]);
            if ($approvals) {
                $approvals->start($row, $employee, self::FLOW);
            }

            return $row;
        });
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

    // rekap jam lembur yang sudah Disetujui per karyawan, per bulan (bahan input uang lembur di modul gaji nanti)
    public function recap(Request $request)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? null;
        [$from, $to] = $this->monthRange($month);

        // query builder (bukan model Overtime): kolom `name` di sini milik tabel employees, bukan aksesor getNameAttribute()
        $rows = DB::table('overtimes')->join('employees', 'employees.id', '=', 'overtimes.employee_id')
            ->where('overtimes.status', 'Disetujui')->whereBetween('overtimes.work_date', [$from, $to])
            ->groupBy('employees.id', 'employees.code', 'employees.name')->orderBy('employees.code')
            ->selectRaw('employees.id as employee_id, employees.code, employees.name, sum(overtimes.hours) as hours, count(*) as total')
            ->get()->map(fn ($r) => ['employee_id' => $r->employee_id, 'code' => $r->code, 'name' => $r->name,
                'hours' => (float) $r->hours, 'total' => (int) $r->total]);

        return ['month' => substr($from, 0, 7), 'total_hours' => $rows->sum('hours'), 'rows' => $rows];
    }
}
