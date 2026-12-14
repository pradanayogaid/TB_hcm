<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryAdjustment extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['amount' => 'integer'];
    }

    // label audit log
    public function getNameAttribute(): string
    {
        return $this->code;
    }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function period() { return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id'); }
    public function steps() { return $this->morphMany(ApprovalStep::class, 'approvable')->orderBy('level'); }
}
