<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\PayrollItem;
use App\Models\PayrollPeriod;
use App\Models\SalaryComponent;
use App\Models\SalaryPayment;
use App\Services\PayrollService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SalaryController extends Controller
{
    private const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    private const READ_ROLES = ['admin', 'hrd', 'finance', 'manajemen'];

    public function __construct(private PayrollService $payroll) {}

    // data utama menu Gaji: komponen, daftar periode, dan karyawan pada satu periode
    public function index(Request $request)
    {
        $periods = PayrollPeriod::withCount(['items', 'items as paid_count' => fn ($q) => $q->where('payment_status', 'Dibayar')])
            ->withSum('items as gross_total', 'gross')->withSum('items as deduction_total', 'deduction')
            ->withSum('items as net_total', 'net')
            ->orderByDesc('year')->orderByDesc('month')->get();

        $selected = $periods->firstWhere('id', (int) $request->query('period')) ?? $periods->first();
        $items = $selected
            ? PayrollItem::with(['employee:id,code,name,position_id', 'employee.position:id,title,department_id', 'employee.position.department:id,name'])
                ->where('payroll_period_id', $selected->id)->get()->sortBy('employee.code')->values()
            : [];

        return [
            'role' => $request->user()->role,
            'components' => SalaryComponent::orderBy('sort_order')->orderBy('id')->get(),
            'periods' => $periods,
            'selected' => $selected?->id,
            'items' => $items,
        ];
    }

    public function item(Request $request, PayrollItem $item)
    {
        $user = $request->user();
        $meId = Employee::where('user_id', $user->id)->value('id');
        $privileged = in_array($user->role, self::READ_ROLES, true);
        // karyawan hanya melihat slip sendiri, dan hanya setelah Finance mengonfirmasi pembayaran
        abort_unless($privileged || ($meId && $item->employee_id === $meId && $item->payment_status === 'Dibayar'), 403, 'Tidak punya akses.');

        return $this->slip($item);
    }

    public function myPayslips(Request $request)
    {
        $meId = Employee::where('user_id', $request->user()->id)->value('id');
        abort_unless($meId, 422, 'Akun ini tidak terhubung ke data karyawan.');

        return PayrollItem::where('employee_id', $meId)->where('payment_status', 'Dibayar')
            ->join('payroll_periods', 'payroll_periods.id', '=', 'payroll_items.payroll_period_id')
            ->orderByDesc('payroll_periods.year')->orderByDesc('payroll_periods.month')
            ->get('payroll_items.*')->map(fn ($i) => $this->slip($i))->values();
    }

    public function saveComponent(Request $request, ?SalaryComponent $salaryComponent = null)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('salary_components', 'name')->ignore($salaryComponent?->id)],
            'type' => ['required', Rule::in(['Earning', 'Deduction'])],
            'calc' => ['required', Rule::in(['Gaji Pokok', 'Tetap', 'Persen', 'Manual'])],
            'value' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'taxable' => ['required', Rule::in(['Ya', 'Tidak', '—'])],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ]);
        $data['value'] = in_array($data['calc'], ['Gaji Pokok', 'Manual'], true) ? 0 : ($data['value'] ?? 0);

        abort_if($data['calc'] === 'Persen' && $data['value'] > 100, 422, 'Persentase maksimal 100.');
        abort_if($data['calc'] === 'Gaji Pokok' && $data['type'] !== 'Earning', 422, 'Gaji Pokok harus bertipe Earning.');
        if ($data['calc'] === 'Gaji Pokok' && $data['status'] === 'Aktif') {
            $other = SalaryComponent::where('calc', 'Gaji Pokok')->where('status', 'Aktif')
                ->when($salaryComponent, fn ($q) => $q->where('id', '!=', $salaryComponent->id))->exists();
            abort_if($other, 422, 'Sudah ada komponen Gaji Pokok yang aktif.');
        }

        if ($salaryComponent) {
            $salaryComponent->update($data);
        } else {
            SalaryComponent::create($data + ['sort_order' => (int) SalaryComponent::max('sort_order') + 1]);
        }

        return response()->noContent();
    }

    public function storePeriod(Request $request)
    {
        $data = $request->validate([
            'year' => ['required', 'integer', 'between:2020,2100'],
            'month' => ['required', 'integer', 'between:1,12'],
            'pay_date' => ['required', 'date_format:Y-m-d'],
        ]);
        abort_if(PayrollPeriod::where('year', $data['year'])->where('month', $data['month'])->exists(), 422, 'Periode tersebut sudah ada.');

        $period = PayrollPeriod::create($data + ['name' => self::MONTHS[$data['month'] - 1].' '.$data['year']]);

        return response()->json($period, 201);
    }

    public function updatePeriod(Request $request, PayrollPeriod $period)
    {
        $data = $request->validate(['pay_date' => ['required', 'date_format:Y-m-d']]);

        DB::transaction(function () use ($period, $data) {
            $locked = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();

            abort_unless(
                $locked->status === 'Draft',
                422,
                'Tanggal periode tidak dapat diubah setelah payroll dihitung atau masuk proses snapshot.'
            );

            $locked->update($data);
        });

        return response()->noContent();
    }

    public function calculate(PayrollPeriod $period)
    {
        return ['items' => $this->payroll->calculate($period)];
    }

    // Finance mengonfirmasi pembayaran manual (tanpa transfer otomatis)
    public function confirmPayments(Request $request, PayrollPeriod $period)
    {
        $data = $request->validate([
            'employee_ids' => ['required', 'array', 'size:1'],
            'employee_ids.*' => ['required', 'integer', 'exists:employees,id'],
            'paid_on' => ['required', 'date_format:Y-m-d'],
            'method' => ['nullable', Rule::in(['Transfer Bank', 'Tunai', 'Lainnya'])],
            'reference' => ['required', 'string', 'max:100'],
            'proof_note' => ['nullable', 'string', 'max:200'],
        ]);

        $paid = DB::transaction(function () use ($request, $period, $data) {
            $p = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();
            $batch = \App\Models\PayrollBatch::where('payroll_period_id', $p->id)
                ->lockForUpdate()->first();

            abort_unless(
                $batch && $batch->status === 'Disetujui'
                && $batch->posting_status === 'POSTED (MOCK)',
                422,
                'Pembayaran hanya dapat dicatat setelah batch disetujui dan POSTED (MOCK).'
            );

            abort_unless(in_array($p->status, ['Disetujui', 'Dibayar sebagian'], true),
                422, 'Periode belum siap dibayar atau sudah lunas.');

            $items = $p->items()->where('payment_status', 'Belum Dibayar')
                ->when(! empty($data['employee_ids']), fn ($q) => $q->whereIn('employee_id', $data['employee_ids']))->get();
            abort_if($items->isEmpty(), 422, 'Tidak ada karyawan yang perlu dibayar.');

            foreach ($items as $item) {
                SalaryPayment::create([
                    'payroll_item_id' => $item->id, 'amount' => $item->net, 'paid_on' => $data['paid_on'],
                    'method' => $data['method'] ?? 'Lainnya', 'reference' => $data['reference'] ?? null,
                    'proof_note' => $data['proof_note'] ?? null, 'confirmed_by' => $request->user()->id,
                ]);
                $item->update(['payment_status' => 'Dibayar']);
            }
            $unpaid = $p->items()->where('payment_status', 'Belum Dibayar')->exists();
            $paidAny = $p->items()->where('payment_status', 'Dibayar')->exists();

            $p->update([
                'status' => $unpaid
                    ? ($paidAny ? 'Dibayar sebagian' : 'Disetujui')
                    : 'Dibayar',
            ]);

            return $items->count();
        });

        return ['paid' => $paid];
    }

    private function slip(PayrollItem $item): PayrollItem
    {
        $item->load([
            'period:id,name,year,month,pay_date,status', 'lines', 'payment.confirmer:id,name',
            'employee:id,code,name,employment_type,position_id,bank_account',
            'employee.position:id,title,department_id', 'employee.position.department:id,name',
        ]);
        $item->employee->makeVisible('bank_account');

        return $item;
    }
}
