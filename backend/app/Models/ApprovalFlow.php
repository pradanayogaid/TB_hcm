<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApprovalFlow extends Model
{
    use Auditable;

    protected $fillable = ['level1', 'level2', 'level3', 'status'];
}
