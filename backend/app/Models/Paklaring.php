<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Paklaring extends Model
{
    protected $fillable = ['employee_id', 'number', 'issue_date', 'end_date', 'masa_kerja', 'recipient_email', 'status', 'sent_at', 'created_by'];

    protected function casts(): array
    {
        return ['issue_date' => 'date', 'end_date' => 'date', 'sent_at' => 'datetime'];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
