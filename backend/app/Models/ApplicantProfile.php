<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApplicantProfile extends Model
{
    protected $fillable = [
        'applicant_account_id',
        'phone',
        'dob',
        'city',
        'edu',
        'school',
        'major',
        'cert',
        'exp',
        'photo_path',
        'cv_path',
        'cv_original_name',
        'cv_mime_type',
        'cv_size',
    ];

    protected function casts(): array
    {
        return [
            'dob' => 'date',
            'cv_size' => 'integer',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ApplicantAccount::class, 'applicant_account_id');
    }
}
