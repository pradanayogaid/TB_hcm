<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryComponent extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['value' => 'decimal:2', 'daily_rates' => 'array'];
    }

    public function employees()
    {
        return $this->belongsToMany(Employee::class, 'salary_component_employee')->withTimestamps();
    }
}
