<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeProcess extends Model
{
    use Auditable;

    protected $guarded = ['id'];
    protected $casts = ['checklist' => 'array'];
    public function employee() { return $this->belongsTo(Employee::class); }
}
