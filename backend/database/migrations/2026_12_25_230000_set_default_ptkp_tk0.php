<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('payroll_settings')
            ->where('key', 'ptkp_tk_0')
            ->where('value', 0)
            ->update(['value' => 54000000, 'updated_at' => now()]);
    }

    public function down(): void
    {
        DB::table('payroll_settings')
            ->where('key', 'ptkp_tk_0')
            ->where('value', 54000000)
            ->update(['value' => 0, 'updated_at' => now()]);
    }
};
