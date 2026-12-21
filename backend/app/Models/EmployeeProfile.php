<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeProfile extends Model
{
    protected $fillable = [
        'employee_id', 'company', 'employment_status_raw', 'nik', 'birth_place', 'address', 'ptkp',
        'bank_name', 'education', 'major', 'blood_type', 'disc_type', 'disc_note', 'coretax',
        'source_row', 'needs_review', 'review_notes',
    ];

    // data pribadi tidak ikut keluar di response JSON kecuali dibuka dengan sengaja
    protected $hidden = ['nik', 'address'];

    protected function casts(): array
    {
        return [
            'nik' => 'encrypted',
            'address' => 'encrypted',
            'needs_review' => 'boolean',
            'review_notes' => 'array',
        ];
    }

    public function employee() { return $this->belongsTo(Employee::class); }
}
