<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('payroll_settings')->where('key', 'overtime_point_2400')->delete();
    }

    public function down(): void
    {
        DB::table('payroll_settings')->insertOrIgnore([
            'key' => 'overtime_point_2400',
            'label' => 'Poin lembur mulai 24:00',
            'value' => 5.5,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
};
