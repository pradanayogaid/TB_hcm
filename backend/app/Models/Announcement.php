<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Announcement extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'broadcast_queued_at' => 'datetime',
            'recipient_employee_ids' => 'array',
        ];
    }

    // label audit log
    public function getNameAttribute(): string
    {
        return $this->number;
    }

    public function author() { return $this->belongsTo(User::class, 'author_id'); }
}
