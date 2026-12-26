<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendancePayrollInput extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'spr' => 'decimal:1',
        'meal_allowance' => 'integer',
        'telephone_allowance' => 'integer',
        'lp' => 'decimal:1',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
