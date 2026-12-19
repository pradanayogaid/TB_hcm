<?php

namespace App\Http\Controllers;

use App\Models\SalaryComponent;
use App\Http\Controllers\Concerns\HandlesApprovalRequests;
use App\Models\Employee;
use App\Models\PayrollPeriod;
use App\Models\SalaryAdjustment;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Penyesuaian gaji (tunjangan, bonus, potongan, uang lembur, BPJS/PPh 21/THR manual) dengan persetujuan alur 'Penggajian'. */
class SalaryAdjustmentController extends Controller
{
    use HandlesApprovalRequests;

    private const FLOW = 'Penggajian';

    // admin, hrd, finance, manajemen (rute dijaga middleware role)
    public function index(Request $request, ApprovalService $approvals)
    {
        $periodId = $request->validate(['period' => ['nullable', 'integer']])['period'] ?? null;
        $me = $this->meOf($request);

        $rows = SalaryAdjustment::with('employee:id,code,name,manager_id', 'period:id,name,year,month,status,calculated_at', 'steps.decider:id,name')
            ->when($periodId, fn ($q) => $q->where('payroll_period_id', $periodId))
            ->orderByDesc('id')->limit(300)->get();
        $this->markDecidable($rows, $approvals, $request, $me);
        // disetujui tetapi belum masuk hitungan (periode belum dihitung atau dihitung sebelum disetujui)
        $rows->each(fn ($r) => $r->setAttribute('needs_calc', $r->status === 'Disetujui' && $r->period?->status !== 'Dibayar'
            && (! $r->period?->calculated_at || $r->updated_at->gt($r->period->calculated_at))));

        return [
            'role' => $request->user()->role,
            'employees' => $this->employeeChoices($request),
            'requests' => $rows,
        ];
    }

    public function store(Request $request, ApprovalService $approvals)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'payroll_period_id' => ['required', 'exists:payroll_periods,id'],
            'component' => ['required', 'string', 'max:100'],
            'amount' => ['required', 'integer', 'not_in:0', 'between:-1000000000,1000000000'],   // negatif = potongan
            'reason' => ['required', 'string', 'max:300'],
        ]);

        $component = SalaryComponent::where('name', trim($data['component']))
            ->where('status', 'Aktif')
            ->first();

        abort_unless($component && in_array($component->type, ['Earning', 'Deduction'], true),
            422, 'Komponen gaji tidak ditemukan, tidak aktif, atau jenisnya tidak valid.');

        $data['component'] = $component->name;
        $componentType = $component->type;
        $amount = (int) $data['amount'];
        if ($componentType === 'Deduction') {
            $amount = -abs($amount);
        } elseif ($componentType === 'Earning') {
            $amount = abs($amount);
        }

        $row = DB::transaction(function () use ($request, $approvals, $data, $amount) {
            $period = PayrollPeriod::whereKey($data['payroll_period_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertEditable($period);

            $employee = Employee::findOrFail($data['employee_id']);
            abort_unless(
                $employee->status === 'Aktif' && $employee->base_salary > 0,
                422,
                'Karyawan tidak aktif atau belum punya gaji pokok.'
            );

            $row = SalaryAdjustment::create([
                'code' => $this->nextCode($period->year),
                'employee_id' => $employee->id,
                'payroll_period_id' => $period->id,
                'component' => $data['component'],
                'amount' => $amount,
                'reason' => $data['reason'],
                'current_level' => 1,
                'created_by' => $request->user()->id,
            ]);

            $approvals->start($row, $employee, self::FLOW);

            return $row;
        });

        return response()->json(
            $row->load('employee:id,code,name,manager_id', 'period:id,name,status', 'steps'),
            201
        );
    }

    public function decide(Request $request, SalaryAdjustment $adjustment, ApprovalService $approvals)
    {
        DB::transaction(function () use ($request, $adjustment, $approvals) {
            $period = PayrollPeriod::whereKey($adjustment->payroll_period_id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertApprovalAllowed($period);

            $lockedAdjustment = SalaryAdjustment::whereKey($adjustment->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->decideRequest(
                $request,
                $lockedAdjustment,
                $approvals,
                self::FLOW
            );
        });

        return response()->noContent();
    }

    public function cancel(Request $request, SalaryAdjustment $adjustment)
    {
        DB::transaction(function () use ($request, $adjustment) {
            $period = PayrollPeriod::whereKey($adjustment->payroll_period_id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertEditable($period);

            $lockedAdjustment = SalaryAdjustment::whereKey($adjustment->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->cancelRequest($request, $lockedAdjustment);
        });

        return response()->noContent();
    }

    // setelah ada pembayaran terkonfirmasi, hitungan periode terkunci
    private function assertApprovalAllowed(PayrollPeriod $period): void
    {
        abort_unless(
            in_array($period->status, ['Draft', 'Dihitung'], true),
            422,
            'Approval penyesuaian hanya dapat dilakukan sebelum payroll dikunci atau dibayar.'
        );
    }

    private function assertEditable(PayrollPeriod $period): void
    {
        abort_unless(
            $period->status === 'Draft',
            422,
            'Periode payroll sudah dihitung atau dikunci. Penyesuaian tidak bisa diubah.'
        );
    }

    private function nextCode(int $year): string
    {
        $prefix = 'ADJ-'.$year.'-';
        $last = SalaryAdjustment::where('code', 'like', $prefix.'%')->orderByDesc('code')->value('code');

        return $prefix.str_pad(($last ? (int) substr($last, strlen($prefix)) : 0) + 1, 3, '0', STR_PAD_LEFT);
    }
}
