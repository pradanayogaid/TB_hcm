<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RecruitmentApplicant extends Model
{
    protected $fillable = [
        'code', 'vacancy_id', 'name', 'email', 'phone', 'source',
        'score', 'stage', 'status', 'applied_at', 'tracking_token_hash',
        'applicant_account_id',
    ];

    protected $hidden = ['tracking_token_hash'];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'applied_at' => 'datetime',
        ];
    }

    public function vacancy(): BelongsTo
    {
        return $this->belongsTo(RecruitmentVacancy::class, 'vacancy_id');
    }

    public function offeringLetters(): HasMany
    {
        return $this->hasMany(OfferingLetter::class, 'applicant_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ApplicantDocument::class, 'applicant_id');
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ApplicantAccount::class, 'applicant_account_id');
    }
}
