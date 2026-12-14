<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeWarning extends Model
{
    use Auditable;

    protected $appends = ['status'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['issued_on' => 'date:Y-m-d', 'valid_until' => 'date:Y-m-d', 'revoked_at' => 'datetime'];
    }

    // label audit log
    public function getNameAttribute(): string
    {
        return $this->number;
    }

    // status dihitung: Dicabut, Selesai (masa berlaku lewat), atau Aktif
    public function getStatusAttribute(): string
    {
        if ($this->revoked_at) {
            return 'Dicabut';
        }

        return $this->valid_until->toDateString() < now('Asia/Jakarta')->toDateString() ? 'Selesai' : 'Aktif';
    }

    public function employee() { return $this->belongsTo(Employee::class); }
}
