<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Overtime extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['work_date' => 'date:Y-m-d', 'hours' => 'float'];
    }

    // dipakai label audit log
    public function getNameAttribute(): string
    {
        return (string) ($this->attributes['number'] ?? '#'.$this->getKey());
    }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function steps() { return $this->morphMany(ApprovalStep::class, 'approvable')->orderBy('level'); }
}
