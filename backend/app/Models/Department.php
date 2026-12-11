<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
    use Auditable;

    protected $fillable = ['division_id', 'head_id', 'name', 'location', 'status'];

    public function division() { return $this->belongsTo(Division::class); }
    public function head() { return $this->belongsTo(Employee::class, 'head_id'); }
    public function positions() { return $this->hasMany(Position::class); }
    public function employees() { return $this->hasManyThrough(Employee::class, Position::class); }
}
