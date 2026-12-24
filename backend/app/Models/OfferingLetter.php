<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OfferingLetter extends Model
{
    protected $fillable = [
        'applicant_id', 'number', 'letter_date', 'join_date', 'position_title', 'salary',
        'allowance', 'contract_type', 'work_location', 'work_time', 'valid_until', 'status',
        'rejection_reason', 'responded_at', 'created_by', 'signature_path', 'signed_at',
    ];

    protected function casts(): array
    {
        return [
            'letter_date' => 'date',
            'join_date' => 'date',
            'valid_until' => 'date',
            'salary' => 'integer',
            'responded_at' => 'datetime',
            'signed_at' => 'datetime',
        ];
    }

    public function applicant()
    {
        return $this->belongsTo(RecruitmentApplicant::class, 'applicant_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Data offering yang aman ditampilkan di portal publik /karir.
    public function toPublic(): ?array
    {
        if ($this->status === 'Draft') {
            return null;
        }

        return [
            'id' => $this->id,
            'number' => $this->number,
            'letter_date' => $this->letter_date?->format('Y-m-d'),
            'position_title' => $this->position_title,
            'join_date' => $this->join_date?->format('Y-m-d'),
            'salary' => (int) $this->salary,
            'allowance' => $this->allowance,
            'contract_type' => $this->contract_type,
            'work_location' => $this->work_location,
            'work_time' => $this->work_time,
            'valid_until' => $this->valid_until?->format('Y-m-d'),
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'responded_at' => $this->responded_at?->toIso8601String(),
            'has_signature' => (bool) $this->signature_path,
            'signed_at' => $this->signed_at?->toIso8601String(),
        ];
    }
}
