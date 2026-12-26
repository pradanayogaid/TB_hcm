<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\SalaryComponent;
use Illuminate\Database\Seeder;

class SalaryComponentEmployeeSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) return;

        // Get all components and set default payroll_group if not set
        $components = SalaryComponent::all();
        foreach ($components as $component) {
            if (empty($component->payroll_group)) {
                $component->payroll_group = 'Tetap';
                $component->save();
            }
        }

        // Get components by payroll group
        $tetapComponents = SalaryComponent::where('payroll_group', 'Tetap')->get();

        $employees = Employee::where('status', 'Aktif')->get();

        foreach ($employees as $employee) {
            // Determine payroll group based on employment type
            $payrollGroup = match($employee->employment_type) {
                'Kontrak' => $employee->payroll_scheme ?: 'Kontrak 1 Tahun',
                'Magang' => 'Magang',
                default => 'Tetap'
            };

            // Get components for this payroll group
            $groupComponents = SalaryComponent::where('payroll_group', $payrollGroup)
                ->orWhere('payroll_group', 'Tetap')
                ->where('status', 'Aktif')
                ->get();

            // Get component IDs
            $componentIds = $groupComponents->pluck('id')->toArray();

            // Also always include Gaji Pokok (it's universal)
            $gajiPokok = SalaryComponent::where('calc', 'Gaji Pokok')->first();
            if ($gajiPokok && !in_array($gajiPokok->id, $componentIds)) {
                $componentIds[] = $gajiPokok->id;
            }

            // Sync to employee
            if (!empty($componentIds)) {
                $employee->salaryComponents()->sync($componentIds);
            }
        }

        echo "Salary components assigned to {$employees->count()} employees.\n";
    }
}