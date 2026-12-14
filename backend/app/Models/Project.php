<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    public function manager() { return $this->belongsTo(Employee::class, 'manager_id'); }
}
