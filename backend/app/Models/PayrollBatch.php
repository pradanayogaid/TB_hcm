<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollBatch extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
            'posted_at' => 'datetime',
        ];
    }

    public function period()
    {
        return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id');
    }

    public function allocations()
    {
        return $this->hasMany(PayrollAllocation::class);
    }

    public function events()
    {
        return $this->hasMany(PayrollBatchEvent::class);
    }

    public function approvalSteps()
    {
        return $this->morphMany(ApprovalStep::class, 'approvable')->orderBy('level');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
