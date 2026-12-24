<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Attendance extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function employee() { return $this->belongsTo(Employee::class); }
    public function shift() { return $this->belongsTo(Shift::class); }
    public function clockInLocation() { return $this->belongsTo(WorkLocation::class, 'clock_in_location_id'); }
    public function clockOutLocation() { return $this->belongsTo(WorkLocation::class, 'clock_out_location_id'); }
}
