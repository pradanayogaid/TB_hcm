<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeaveType extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['paid' => 'boolean', 'deducts_balance' => 'boolean', 'calendar_days' => 'boolean'];
    }
}
