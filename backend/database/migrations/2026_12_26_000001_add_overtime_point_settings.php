<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        $rows = [];
        foreach ([
            '20:00' => 1.5, '20:30' => 2, '21:00' => 2.5,
            '21:30' => 3, '22:00' => 3.5, '22:30' => 4,
            '23:00' => 4.5, '23:30' => 5, '24:00' => 5.5,
        ] as $time => $points) {
            $rows[] = [
                'key' => 'overtime_point_'.str_replace(':', '', $time),
                'label' => 'Poin lembur mulai '.$time,
                'value' => $points,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }
        DB::table('payroll_settings')->insertOrIgnore($rows);
    }

    public function down(): void
    {
        DB::table('payroll_settings')->where('key', 'like', 'overtime_point_%')->delete();
    }
};
