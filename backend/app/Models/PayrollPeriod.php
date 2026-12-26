<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollPeriod extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'pay_date' => 'date:Y-m-d',
            'attendance_start_date' => 'date:Y-m-d',
            'attendance_end_date' => 'date:Y-m-d',
            'calculated_at' => 'datetime',
        ];
    }

    public function items() { return $this->hasMany(PayrollItem::class); }
}
