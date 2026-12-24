<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('work_locations')->orderBy('id')->get(['name', 'payroll_location'])->each(function ($location) {
            DB::table('attendances')
                ->whereNull('payroll_location')
                ->where('location_name', $location->name)
                ->update(['payroll_location' => $location->payroll_location ?? 'WS']);
        });

        DB::table('attendances')->whereNull('payroll_location')->update(['payroll_location' => 'WS']);
    }

    public function down(): void
    {
        // The source values are the saved location categories, so they cannot be removed safely.
    }
};
