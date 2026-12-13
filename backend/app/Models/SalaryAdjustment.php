<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryAdjustment extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    // label audit log
    public function getNameAttribute(): string
    {
        return $this->code;
    }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function period() { return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id'); }
}
