<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('work_locations', function (Blueprint $table) {
            $table->string('payroll_location', 2)->default('WS');
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->string('payroll_location', 2)->nullable();
        });

        Schema::table('attendance_corrections', function (Blueprint $table) {
            $table->foreignId('location_id')
                ->nullable()
                ->constrained('work_locations')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_corrections', function (Blueprint $table) {
            $table->dropConstrainedForeignId('location_id');
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->dropColumn('payroll_location');
        });

        Schema::table('work_locations', function (Blueprint $table) {
            $table->dropColumn('payroll_location');
        });
    }
};
