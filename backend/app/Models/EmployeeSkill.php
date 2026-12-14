<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeSkill extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function getNameAttribute(): string { return $this->skill?->name ?? '#'.$this->getKey(); }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function skill() { return $this->belongsTo(Skill::class); }
}
