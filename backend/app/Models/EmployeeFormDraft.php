<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeFormDraft extends Model
{
    protected $fillable = ['user_id', 'payload'];

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
