<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payroll_periods', function (Blueprint $table) {
            $table->date('attendance_start_date')->nullable();
            $table->date('attendance_end_date')->nullable();
        });

        DB::table('payroll_periods')->orderBy('id')->get(['id', 'year', 'month'])->each(function ($period) {
            DB::table('payroll_periods')->where('id', $period->id)->update([
                'attendance_start_date' => Carbon::create((int) $period->year, (int) $period->month, 1)->subMonth()->setDay(26)->toDateString(),
                'attendance_end_date' => Carbon::create((int) $period->year, (int) $period->month, 25)->toDateString(),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('payroll_periods', function (Blueprint $table) {
            $table->dropColumn(['attendance_start_date', 'attendance_end_date']);
        });
    }
};
