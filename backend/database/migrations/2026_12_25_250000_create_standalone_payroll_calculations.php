<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('standalone_payroll_calculations', function (Blueprint $table) {
            $table->id();
            $table->string('period_name', 80);
            $table->date('attendance_start_date');
            $table->date('attendance_end_date');
            $table->date('pay_date');
            $table->string('employee_code', 30)->nullable();
            $table->string('employee_name', 255);
            $table->unsignedBigInteger('base_salary')->default(0);
            $table->json('earnings');
            $table->json('deductions');
            $table->unsignedBigInteger('gross');
            $table->unsignedBigInteger('deduction_total');
            $table->unsignedBigInteger('net');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('standalone_payroll_calculations');
    }
};
