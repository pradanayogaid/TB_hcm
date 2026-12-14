<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanyPolicy extends Model
{
    use Auditable;

    protected $table = 'company_policies';

    protected $guarded = ['id'];
}
