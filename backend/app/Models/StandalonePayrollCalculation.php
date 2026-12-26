<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StandalonePayrollCalculation extends Model
{
    protected $fillable = [
        'payroll_period_id', 'period_name', 'attendance_start_date', 'attendance_end_date', 'pay_date',
        'employee_code', 'employee_name', 'base_salary', 'earnings', 'deductions',
        'gross', 'deduction_total', 'net', 'total_ws', 'total_lk', 'total_lp',
        'total_late', 'total_spr', 'total_overtime', 'total_tb', 'total_kkb', 'status',
        'location_qty', 'location_price', 'allowance_qty', 'allowance_price', 'company_qty', 'company_price',
        'location_name', 'allowance_name', 'company_name',
        'location_items', 'allowance_items', 'company_items',
    ];

    protected function casts(): array
    {
        return [
            'attendance_start_date' => 'date:Y-m-d',
            'attendance_end_date' => 'date:Y-m-d',
            'pay_date' => 'date:Y-m-d',
            'earnings' => 'array',
            'deductions' => 'array',
            'total_spr' => 'decimal:1',
            'total_overtime' => 'decimal:1',
            'total_tb' => 'decimal:1',
            'total_kkb' => 'decimal:1',
            'location_qty' => 'decimal:2',
            'location_price' => 'decimal:2',
            'allowance_qty' => 'decimal:2',
            'allowance_price' => 'decimal:2',
            'company_qty' => 'decimal:2',
            'company_price' => 'decimal:2',
            'location_items' => 'array',
            'allowance_items' => 'array',
            'company_items' => 'array',
        ];
    }

    public function period()
    {
        return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id');
    }
}
