<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IssuedPayslip extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['lines' => 'array', 'issued_at' => 'datetime'];
    }

    public function period() { return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id'); }
    public function employee() { return $this->belongsTo(Employee::class); }
}
