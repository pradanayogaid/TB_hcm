<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Position extends Model
{
    use Auditable;

    protected $fillable = ['department_id', 'title', 'level', 'status', 'job_summary', 'qualification'];

    public function department() { return $this->belongsTo(Department::class); }
    public function employees() { return $this->hasMany(Employee::class); }
}
