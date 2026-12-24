<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            $table->foreignId('clock_in_location_id')
                ->nullable()
                ->after('location_name')
                ->constrained('work_locations')
                ->nullOnDelete();
            $table->foreignId('clock_out_location_id')
                ->nullable()
                ->after('clock_in_location_id')
                ->constrained('work_locations')
                ->nullOnDelete();
        });

        DB::table('work_locations')->orderBy('id')->get(['id', 'name'])->each(function ($location) {
            DB::table('attendances')
                ->whereNull('clock_in_location_id')
                ->where('location_name', $location->name)
                ->update(['clock_in_location_id' => $location->id]);
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            $table->dropConstrainedForeignId('clock_out_location_id');
            $table->dropConstrainedForeignId('clock_in_location_id');
        });
    }
};
