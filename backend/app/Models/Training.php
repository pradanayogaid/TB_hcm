<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Training extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['training_date' => 'date:Y-m-d', 'hours' => 'float'];
    }

    public function employee() { return $this->belongsTo(Employee::class); }
}
