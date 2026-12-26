<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_payroll_inputs', function (Blueprint $table) {
            $table->unsignedInteger('meal_allowance')->default(0)->after('spr');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_payroll_inputs', function (Blueprint $table) {
            $table->dropColumn('meal_allowance');
        });
    }
};
