<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryPayment extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['paid_on' => 'date:Y-m-d'];
    }

    // label audit log
    public function getNameAttribute(): string
    {
        return 'Pembayaran gaji #'.$this->payroll_item_id;
    }

    public function confirmer() { return $this->belongsTo(User::class, 'confirmed_by'); }
}
