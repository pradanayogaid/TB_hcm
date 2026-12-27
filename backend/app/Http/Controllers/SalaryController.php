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
            ? PayrollItem::with(['employee:id,code,name,position_id', 'employee.position:id,title,department_id', 'employee.position.department:id,name', 'lines'])
                ->where('payroll_period_id', $selected->id)->get()->sortBy('employee.code')->values()
            : [];

        $activeEmployees = Employee::where('status', 'Aktif')
            ->with(['profile:id,employee_id,bpjs_tk_member', 'position:id,title'])
            ->orderBy('code')
            ->get();

        $activeIds = $activeEmployees->pluck('id')->all();

        $components = SalaryComponent::with(['employees:id,status'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (SalaryComponent $c) use ($activeIds) {
                $assignedIds = $c->employees->pluck('id')->map(fn ($id) => (int) $id)->values()->all();
                $assignedActiveCount = count(array_intersect($assignedIds, $activeIds));
                $employeeCount = $c->status === 'Aktif' ? $assignedActiveCount : 0;

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'type' => $c->type,
                    'calc' => $c->calc,
                    'payroll_group' => $c->payroll_group,
                    'value' => $c->value,
                    'daily_rates' => $c->daily_rates,
                    'taxable' => $c->taxable,
                    'status' => $c->status,
                    'sort_order' => $c->sort_order,
                    'employee_count' => $employeeCount,
                    'employee_ids' => $assignedIds,
                ];
            })
            ->values();

        return [
            'role' => $request->user()->role,
            'components' => $components,
            'active_employees' => $activeEmployees->map(fn ($e) => [
                'id' => $e->id,
                'code' => $e->code,
                'name' => $e->name,
                'employment_type' => $e->employment_type,
                'payroll_scheme' => $e->payroll_scheme,
                'position' => optional($e->position)->title,
                'base_salary' => (int) $e->base_salary,
                'ptkp' => $e->ptkp,
            ])->values(),
            'periods' => $periods,
            'selected' => $selected?->id,
            'items' => $items,
        ];
    }

    public function overtimeCalculation(Request $request)
    {
        $data = $request->validate([
            'period_id' => ['required', 'integer', 'exists:payroll_periods,id'],
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
        ]);
        $period = PayrollPeriod::findOrFail($data['period_id']);
        abort_unless($period->attendance_start_date && $period->attendance_end_date, 422, 'Rentang absensi periode belum diatur.');

        $settings = DB::table('payroll_settings')->where('key', 'like', 'overtime_%')->pluck('value', 'key');
        $rows = DB::table('overtimes')
            ->leftJoin('attendances', function ($join) {
                $join->on('attendances.employee_id', '=', 'overtimes.employee_id')
                    ->on('attendances.date', '=', 'overtimes.work_date');
            })
            ->where('overtimes.employee_id', $data['employee_id'])
            ->where('overtimes.status', 'Disetujui')
            ->where('attendances.review_status', 'Valid')
            ->whereNotNull('attendances.clock_in')
            ->whereNotNull('attendances.clock_out')
            ->whereBetween('overtimes.work_date', [
                $period->attendance_start_date->toDateString(),
                $period->attendance_end_date->toDateString(),
            ])
            ->orderBy('overtimes.work_date')->orderBy('overtimes.id')
            ->get(['overtimes.id', 'overtimes.work_date', 'overtimes.overtime_type', 'overtimes.clock_out', 'attendances.clock_out as attendance_clock_out']);

        return ['rows' => $rows->map(function ($row) use ($settings) {
            $company = in_array($row->overtime_type, ['TB', 'KKB'], true) ? $row->overtime_type : null;
            $clockOut = substr((string) ($row->attendance_clock_out ?: $row->clock_out), 0, 5);
            $minutes = $clockOut === '00:00' ? 1440 : (preg_match('/^(?:[01]\\d|2[0-3]):[0-5]\\d$/D', $clockOut)
                ? ((int) substr($clockOut, 0, 2) * 60 + (int) substr($clockOut, 3, 2)) : null);
            $first = $company === 'KKB' ? 1020 : 1200;
            $points = 0;
            if ($company && $minutes !== null && $minutes >= $first) {
                $bucket = min(1440, $first + intdiv($minutes - $first, 30) * 30);
                $key = $company === 'KKB'
                    ? 'overtime_kkb_point_'.sprintf('%02d%02d', intdiv($bucket, 60), $bucket % 60)
                    : 'overtime_point_'.sprintf('%02d%02d', intdiv($bucket, 60), $bucket % 60);
                $points = $company === 'TB' && $bucket === 1440 ? 5.5 : (float) ($settings[$key] ?? 0);
            }
            $rate = $company ? (float) ($settings['overtime_rate_'.strtolower($company)] ?? 0) : 0;
            return [
                'id' => $row->id,
                'date' => substr((string) $row->work_date, 0, 10),
                'company' => $company,
                'clock_out' => $clockOut ?: null,
                'points' => $points,
                'rate' => $rate,
                'total' => round($points * $rate, 2),
            ];
        })->values()];
    }

    public function item(Request $request, PayrollItem $item)
    {
        $user = $request->user();
        $meId = Employee::where('user_id', $user->id)->value('id');
        $privileged = $user->hasHcmPermission('salary-calc') || $user->hasHcmPermission('salary-history');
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
            'name' => ['required', 'string', 'max:100', Rule::unique('salary_components', 'name')->where('payroll_group', $request->input('payroll_group'))->ignore($salaryComponent?->id)],
            'type' => ['required', Rule::in(['Earning', 'Deduction'])],
            'calc' => ['required', Rule::in(['Gaji Pokok', 'Tetap', 'Persen', 'Manual'])],
            'payroll_group' => ['required', Rule::in(['Tetap', 'Kontrak 1 Tahun', 'Kontrak 3 Bulan', 'Magang'])],
            'value' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'daily_rates' => ['nullable', 'array'],
            'daily_rates.*.weekday' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'daily_rates.*.weekend' => ['nullable', 'numeric', 'min:0', 'max:1999999998'],
            'taxable' => ['required', Rule::in(['Ya', 'Tidak', '—'])],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
            'employee_ids' => ['nullable', 'array'],
            'employee_ids.*' => ['integer', 'exists:employees,id'],
        ]);
        $employeeIds = array_key_exists('employee_ids', $data) ? ($data['employee_ids'] ?? []) : null;
        unset($data['employee_ids']);
        if (isset($data['daily_rates'])) {
            foreach ($data['daily_rates'] as &$rates) {
                $rates['weekend'] = isset($rates['weekday']) ? round((float) $rates['weekday'] * 2, 2) : null;
            }
            unset($rates);
        }
        $data['value'] = in_array($data['calc'], ['Gaji Pokok', 'Manual'], true) ? 0 : ($data['value'] ?? 0);

        abort_if($data['calc'] === 'Persen' && $data['value'] > 100, 422, 'Persentase maksimal 100.');
        abort_if($data['calc'] === 'Gaji Pokok' && $data['type'] !== 'Earning', 422, 'Gaji Pokok harus bertipe Earning.');
        if ($data['calc'] === 'Gaji Pokok' && $data['status'] === 'Aktif') {
            $other = SalaryComponent::where('calc', 'Gaji Pokok')->where('status', 'Aktif')->where('payroll_group', $data['payroll_group'])
                ->when($salaryComponent, fn ($q) => $q->where('id', '!=', $salaryComponent->id))->exists();
            abort_if($other, 422, 'Sudah ada komponen Gaji Pokok yang aktif.');
        }

        if ($salaryComponent) {
            $salaryComponent->update($data);
            $component = $salaryComponent;
        } else {
            $component = SalaryComponent::create($data + ['sort_order' => (int) SalaryComponent::max('sort_order') + 1]);
        }

        if ($employeeIds !== null) {
            $component->employees()->sync($employeeIds);
        }

        return response()->json($component->load('employees:id'), $salaryComponent ? 200 : 201);
    }

    public function destroyComponent(SalaryComponent $salaryComponent)
    {
        $salaryComponent->delete();

        return response()->noContent();
    }

    public function updateEmployeeBaseSalary(Request $request, Employee $employee)
    {
        $data = $request->validate([
            'base_salary' => ['required', 'integer', 'min:0', 'max:99999999999'],
        ]);

        $employee->update(['base_salary' => $data['base_salary']]);

        return [
            'employee_id' => $employee->id,
            'base_salary' => (int) $employee->base_salary,
        ];
    }

    public function storePeriod(Request $request)
    {
        $data = $request->validate([
            'year' => ['required', 'integer', 'between:2020,2100'],
            'month' => ['required', 'integer', 'between:1,12'],
            'attendance_start_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:attendance_end_date'],
            'attendance_end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:attendance_start_date'],
            'pay_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:attendance_end_date'],
        ]);
        abort_if(PayrollPeriod::where('year', $data['year'])->where('month', $data['month'])->exists(), 422, 'Periode tersebut sudah ada.');

        $period = PayrollPeriod::create($data + ['name' => self::MONTHS[$data['month'] - 1].' '.$data['year']]);

        return response()->json($period, 201);
    }

    public function updatePeriod(Request $request, PayrollPeriod $period)
    {
        $data = $request->validate([
            'year' => ['sometimes', 'required', 'integer', 'between:2020,2100'],
            'month' => ['sometimes', 'required', 'integer', 'between:1,12'],
            'attendance_start_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:attendance_end_date'],
            'attendance_end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:attendance_start_date'],
            'pay_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:attendance_end_date'],
        ]);

        DB::transaction(function () use ($period, $data) {
            $locked = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();

            abort_unless(
                $locked->status === 'Draft',
                422,
                'Tanggal periode tidak dapat diubah setelah payroll dihitung atau masuk proses snapshot.'
            );

            $year = $data['year'] ?? $locked->year;
            $month = $data['month'] ?? $locked->month;
            abort_if(
                PayrollPeriod::where('year', $year)->where('month', $month)->where('id', '!=', $locked->id)->exists(),
                422,
                'Periode bulan dan tahun tersebut sudah ada.'
            );

            $locked->update([
                'year' => $year,
                'month' => $month,
                'name' => self::MONTHS[$month - 1].' '.$year,
                'pay_date' => $data['pay_date'],
                'attendance_start_date' => $data['attendance_start_date'],
                'attendance_end_date' => $data['attendance_end_date'],
            ]);
        });

        return response()->noContent();
    }

    public function destroyPeriod(PayrollPeriod $period)
    {
        DB::transaction(function () use ($period) {
            $locked = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->status === 'Draft', 422, 'Hanya periode Draft yang dapat dihapus.');
            abort_if($locked->items()->exists(), 422, 'Periode memiliki hasil payroll dan tidak dapat dihapus.');
            abort_if(DB::table('payroll_batches')->where('payroll_period_id', $locked->id)->exists(), 422, 'Periode sudah memiliki proses approval payroll.');
            abort_if(DB::table('salary_adjustments')->where('payroll_period_id', $locked->id)->exists(), 422, 'Periode memiliki penyesuaian gaji dan tidak dapat dihapus.');

            $locked->delete();
        });

        return response()->noContent();
    }

    public function calculate(PayrollPeriod $period)
    {
        return ['items' => $this->payroll->calculate($period)];
    }

    public function preview(PayrollPeriod $period)
    {
        return ['items' => $this->payroll->preview($period)];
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
