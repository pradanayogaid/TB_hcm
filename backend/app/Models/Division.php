<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Division extends Model
{
    use Auditable;

    protected $fillable = ['name'];

    public function departments() { return $this->hasMany(Department::class); }
}
