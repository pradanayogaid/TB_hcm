<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RecruitmentVacancy extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'opened_at' => 'date',
            'closing_at' => 'date',
            'published_at' => 'datetime',
            'applicants' => 'integer',
        ];
    }

    public function getNameAttribute(): string
    {
        return $this->code;
    }
}
