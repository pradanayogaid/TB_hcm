<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DisciplineRecord extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['occurred_on' => 'date:Y-m-d'];
    }

    // label audit log
    public function getNameAttribute(): string
    {
        return $this->event;
    }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function warning() { return $this->belongsTo(EmployeeWarning::class, 'warning_id'); }
}
