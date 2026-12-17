<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorkLocationRequest extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}
