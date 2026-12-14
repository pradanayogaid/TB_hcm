<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollAllocation extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'hours' => 'decimal:1',
            'amount' => 'integer',
        ];
    }

    public function batch()
    {
        return $this->belongsTo(PayrollBatch::class, 'payroll_batch_id');
    }

    public function payrollItem()
    {
        return $this->belongsTo(PayrollItem::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function project()
    {
        return $this->belongsTo(Project::class);
    }
}
