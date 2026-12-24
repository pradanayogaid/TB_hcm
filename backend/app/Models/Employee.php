<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    use Auditable;

    protected $fillable = [
        'code', 'user_id', 'position_id', 'manager_id', 'name', 'email', 'phone', 'gender',
        'birth_date', 'join_date', 'employment_type', 'contract_end', 'work_location',
        'payroll_scheme', 'payroll_category', 'payroll_location',
        'payroll_kkb_daily_rate', 'payroll_tb_daily_rate',
        'status', 'base_salary', 'employer_contribution', 'npwp', 'bpjs_number', 'bank_account',
        'company', 'ptkp', 'nik', 'birth_place', 'address', 'education', 'major', 'blood_type', 'disc_character', 'note', 'coretax',
    ];

    // tidak ikut keluar di response JSON kecuali dibuka dengan sengaja
    protected $hidden = ['base_salary', 'employer_contribution', 'npwp', 'bpjs_number', 'bank_account'];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date:Y-m-d', 'join_date' => 'date:Y-m-d', 'contract_end' => 'date:Y-m-d',
            'npwp' => 'encrypted', 'bpjs_number' => 'encrypted', 'bank_account' => 'encrypted',
        ];
    }

    public function user() { return $this->belongsTo(User::class); }
    public function position() { return $this->belongsTo(Position::class); }
    public function manager() { return $this->belongsTo(self::class, 'manager_id'); }
    public function subordinates() { return $this->hasMany(self::class, 'manager_id'); }
    public function profile() { return $this->hasOne(EmployeeProfile::class); }
}
