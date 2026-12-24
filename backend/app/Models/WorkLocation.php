<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorkLocation extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function attendances() { return $this->hasMany(Attendance::class, 'clock_in_location_id'); }
    public function clockOutAttendances() { return $this->hasMany(Attendance::class, 'clock_out_location_id'); }
}
