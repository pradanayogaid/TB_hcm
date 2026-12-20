<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('payroll_scheme', 30)->nullable();
            $table->string('payroll_category', 10)->nullable();
            $table->string('payroll_location', 10)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn([
                'payroll_scheme',
                'payroll_category',
                'payroll_location',
            ]);
        });
    }
};
