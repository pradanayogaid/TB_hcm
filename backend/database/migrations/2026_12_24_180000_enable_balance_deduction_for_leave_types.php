<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const DEFAULT_TYPES = [
        'Cuti Tahunan',
        'Cuti Sakit',
        'Izin',
        'Cuti Melahirkan',
        'Cuti Menikah',
        'Cuti Khusus',
    ];

    public function up(): void
    {
        DB::table('leave_types')
            ->whereIn('name', self::DEFAULT_TYPES)
            ->update(['deducts_balance' => true]);
    }

    public function down(): void
    {
        DB::table('leave_types')
            ->whereIn('name', array_slice(self::DEFAULT_TYPES, 1))
            ->update(['deducts_balance' => false]);
    }
};
