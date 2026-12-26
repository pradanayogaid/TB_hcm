<?php

namespace App\Http\Controllers;

use App\Models\StandalonePayrollCalculation;
use App\Models\PayrollPeriod;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class StandalonePayrollCalculationController extends Controller
{
    public function index()
    {
        return StandalonePayrollCalculation::query()
            ->orderByDesc('pay_date')
            ->orderBy('period_name')
            ->orderBy('employee_name')
            ->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $calculation = StandalonePayrollCalculation::create($this->totals($data));

        return response()->json($calculation, 201);
    }

    public function update(Request $request, StandalonePayrollCalculation $calculation)
    {
        $data = $this->validated($request);
        $calculation->update($this->totals($data));

        return $calculation->fresh();
    }

    public function destroy(StandalonePayrollCalculation $calculation)
    {
        $calculation->delete();

        return response()->noContent();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'payroll_period_id' => ['required', 'integer', 'exists:payroll_periods,id'],
            'employee_code' => ['nullable', 'string', 'max:30'],
            'employee_name' => ['required', 'string', 'max:255'],
            'base_salary' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'total_ws' => ['required', 'integer', 'min:0', 'max:999999'],
            'total_lk' => ['required', 'integer', 'min:0', 'max:999999'],
            'total_lp' => ['required', 'integer', 'min:0', 'max:999999'],
            'total_late' => ['required', 'integer', 'min:0', 'max:999999'],
            'total_spr' => ['required', 'numeric', 'min:0', 'max:99999999.9', 'decimal:0,1'],
            'total_overtime' => ['required', 'numeric', 'min:0', 'max:9999999.9', 'decimal:0,1'],
            'total_tb' => ['required', 'numeric', 'min:0', 'max:9999999.9', 'decimal:0,1'],
            'total_kkb' => ['required', 'numeric', 'min:0', 'max:9999999.9', 'decimal:0,1'],
            'location_qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'location_price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'allowance_qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'allowance_price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'company_qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'company_price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'location_name' => ['nullable', 'string', 'max:255'],
            'allowance_name' => ['nullable', 'string', 'max:255'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'location_items' => ['sometimes', 'array', 'max:100'],
            'location_items.*.name' => ['required', 'string', 'max:255'],
            'location_items.*.qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'location_items.*.price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'allowance_items' => ['sometimes', 'array', 'max:100'],
            'allowance_items.*.name' => ['required', 'string', 'max:255'],
            'allowance_items.*.qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'allowance_items.*.price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'company_items' => ['sometimes', 'array', 'max:100'],
            'company_items.*.name' => ['required', 'string', 'max:255'],
            'company_items.*.qty' => ['required', 'numeric', 'min:0', 'max:999999999.99', 'decimal:0,2'],
            'company_items.*.price' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'earnings' => ['sometimes', 'array', 'max:50'],
            'earnings.*.name' => ['required', 'string', 'max:100'],
            'earnings.*.amount' => ['required', 'integer', 'min:0', 'max:99999999999'],
            'deductions' => ['sometimes', 'array', 'max:50'],
            'deductions.*.name' => ['required', 'string', 'max:100'],
            'deductions.*.amount' => ['required', 'integer', 'min:0', 'max:99999999999'],
        ]);
    }

    private function totals(array $data): array
    {
        $period = PayrollPeriod::findOrFail($data['payroll_period_id']);
        $earnings = array_values($data['earnings'] ?? []);
        $deductions = array_values($data['deductions'] ?? []);
        $gross = (int) $data['base_salary'] + array_sum(array_map(fn ($line) => (int) $line['amount'], $earnings));
        $deductionTotal = array_sum(array_map(fn ($line) => (int) $line['amount'], $deductions));

        if ($deductionTotal > $gross) {
            throw ValidationException::withMessages([
                'deductions' => 'Total potongan tidak boleh melebihi total pendapatan.',
            ]);
        }

        return [
            'payroll_period_id' => $period->id,
            'period_name' => $period->name,
            'attendance_start_date' => $period->attendance_start_date,
            'attendance_end_date' => $period->attendance_end_date,
            'pay_date' => $period->pay_date,
            'employee_code' => isset($data['employee_code']) ? trim($data['employee_code']) ?: null : null,
            'employee_name' => trim($data['employee_name']),
            'base_salary' => (int) $data['base_salary'],
            'total_ws' => (int) $data['total_ws'],
            'total_lk' => (int) $data['total_lk'],
            'total_lp' => (int) $data['total_lp'],
            'total_late' => (int) $data['total_late'],
            'total_spr' => $data['total_spr'],
            'total_overtime' => $data['total_overtime'],
            'total_tb' => $data['total_tb'],
            'total_kkb' => $data['total_kkb'],
            'location_qty' => $data['location_qty'],
            'location_price' => (int) $data['location_price'],
            'allowance_qty' => $data['allowance_qty'],
            'allowance_price' => (int) $data['allowance_price'],
            'company_qty' => $data['company_qty'],
            'company_price' => (int) $data['company_price'],
            'location_name' => isset($data['location_name']) ? trim($data['location_name']) ?: null : null,
            'allowance_name' => isset($data['allowance_name']) ? trim($data['allowance_name']) ?: null : null,
            'company_name' => isset($data['company_name']) ? trim($data['company_name']) ?: null : null,
            'location_items' => $this->normalizedGroupItems($data['location_items'] ?? []),
            'allowance_items' => $this->normalizedGroupItems($data['allowance_items'] ?? []),
            'company_items' => $this->normalizedGroupItems($data['company_items'] ?? []),
            'earnings' => $earnings,
            'deductions' => $deductions,
            'gross' => $gross,
            'deduction_total' => $deductionTotal,
            'net' => $gross - $deductionTotal,
        ];
    }

    private function normalizedGroupItems(array $items): array
    {
        return array_values(array_map(fn ($item) => [
            'name' => trim($item['name']),
            'qty' => (float) $item['qty'],
            'price' => (int) $item['price'],
        ], $items));
    }
}
