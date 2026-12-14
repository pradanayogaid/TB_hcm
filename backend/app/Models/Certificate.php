<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Certificate extends Model
{
    use Auditable;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['issued_date' => 'date:Y-m-d', 'expiry_date' => 'date:Y-m-d'];
    }

    public function employee() { return $this->belongsTo(Employee::class); }
}
