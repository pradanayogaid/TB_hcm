<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollItem extends Model
{
    protected $guarded = ['id'];

    public function period() { return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id'); }
    public function employee() { return $this->belongsTo(Employee::class); }
    public function lines() { return $this->hasMany(PayrollItemLine::class); }
    public function payment() { return $this->hasOne(SalaryPayment::class); }
}
