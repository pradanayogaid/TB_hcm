<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\IssuedPayslip;
use App\Models\PayrollPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class IssuedPayslipController extends Controller
{
    public function index(Request $request)
    {
        $query = IssuedPayslip::with(['employee:id,code,name,position_id', 'employee.position:id,title', 'period:id,name'])
            ->orderByDesc('issued_at');
        if ($request->filled('period_id')) {
            $query->where('payroll_period_id', $request->integer('period_id'));
        }

        return $query->get();
    }

    public function show(IssuedPayslip $slip)
    {
        return $slip->load(['employee:id,code,name,position_id', 'employee.position:id,title', 'period:id,name']);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'payroll_period_id' => ['required', 'integer', 'exists:payroll_periods,id'],
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
            'lines' => ['required', 'array', 'min:1', 'max:100'],
            'lines.*.name' => ['required', 'string', 'max:100'],
            'lines.*.type' => ['required', 'in:Earning,Deduction'],
            'lines.*.amount' => ['required', 'integer', 'min:0', 'max:99999999999'],
        ]);

        return DB::transaction(function () use ($data, $request) {
            $period = PayrollPeriod::whereKey($data['payroll_period_id'])->lockForUpdate()->firstOrFail();
            $employee = Employee::findOrFail($data['employee_id']);
            if ($employee->status !== 'Aktif') {
                throw ValidationException::withMessages(['employee_id' => 'Karyawan tidak aktif.']);
            }
            if (IssuedPayslip::where('payroll_period_id', $period->id)->where('employee_id', $employee->id)->exists()) {
                throw ValidationException::withMessages(['employee_id' => 'Slip gaji untuk karyawan dan periode ini sudah terbit.']);
            }
            $lines = collect($data['lines'])->map(fn ($line) => [
                'name' => trim($line['name']), 'type' => $line['type'], 'amount' => (int) $line['amount'],
            ])->values()->all();
            $gross = collect($lines)->where('type', 'Earning')->sum('amount');
            $deduction = collect($lines)->where('type', 'Deduction')->sum('amount');
            if ($deduction > $gross) {
                throw ValidationException::withMessages(['lines' => 'Total potongan melebihi pendapatan.']);
            }
            $slip = IssuedPayslip::create([
                'payroll_period_id' => $period->id, 'employee_id' => $employee->id,
                'lines' => $lines, 'gross' => $gross, 'deduction' => $deduction,
                'net' => $gross - $deduction, 'issued_at' => now(), 'issued_by' => $request->user()->id,
            ]);

            return response()->json($slip->load(['employee:id,code,name,position_id', 'employee.position:id,title', 'period:id,name']), 201);
        });
    }
}
