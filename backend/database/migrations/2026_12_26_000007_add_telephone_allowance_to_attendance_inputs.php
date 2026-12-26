<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_payroll_inputs', function (Blueprint $table) {
            $table->unsignedInteger('telephone_allowance')->default(0)->after('meal_allowance');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_payroll_inputs', function (Blueprint $table) {
            $table->dropColumn('telephone_allowance');
        });
    }
};