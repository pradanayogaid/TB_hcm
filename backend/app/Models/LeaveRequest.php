<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeaveRequest extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected $hidden = ['document_path', 'document_original_name', 'document_mime_type'];

    protected function casts(): array
    {
        return ['start_date' => 'date:Y-m-d', 'end_date' => 'date:Y-m-d', 'l1_at' => 'datetime', 'l2_at' => 'datetime'];
    }

    // dipakai label audit log
    public function getNameAttribute(): string
    {
        return $this->number;
    }

    public function employee() { return $this->belongsTo(Employee::class); }
    public function steps() { return $this->morphMany(ApprovalStep::class, 'approvable')->orderBy('level'); }
    public function type() { return $this->belongsTo(LeaveType::class, 'leave_type_id'); }
}
