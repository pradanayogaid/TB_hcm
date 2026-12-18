<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\CarbonImmutable;

class ContractReminderController extends Controller
{
    public function index()
    {
        $today = CarbonImmutable::today('Asia/Jakarta');
        $limit = $today->addDays(6);

        $employees = Employee::query()
            ->where('status', 'Aktif')
            ->where('employment_type', '!=', 'Tetap')
            ->whereNotNull('contract_end')
            ->whereDate('contract_end', '>=', $today->toDateString())
            ->whereDate('contract_end', '<=', $limit->toDateString())
            ->orderBy('contract_end')
            ->get(['id', 'code', 'name', 'contract_end']);

        return $employees->map(function ($employee) use ($today) {
            $end = CarbonImmutable::parse($employee->contract_end, 'Asia/Jakarta');

            return [
                'id' => $employee->id,
                'code' => $employee->code,
                'name' => $employee->name,
                'contract_end' => $end->toDateString(),
                'days_remaining' => (int) $today->diffInDays($end, false),
            ];
        })->values();
    }
}
