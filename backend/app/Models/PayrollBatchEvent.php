<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollBatchEvent extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function batch()
    {
        return $this->belongsTo(PayrollBatch::class, 'payroll_batch_id');
    }

    public function performer()
    {
        return $this->belongsTo(User::class, 'performed_by');
    }
}
