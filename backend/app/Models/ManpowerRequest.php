<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ManpowerRequest extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['start_date' => 'date:Y-m-d', 'end_date' => 'date:Y-m-d'];
    }

    // dipakai label audit log
    public function getNameAttribute(): string { return $this->number; }

    public function project() { return $this->belongsTo(Project::class); }
}
