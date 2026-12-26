<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->foreignId('payroll_period_id')->nullable()->after('id')->constrained('payroll_periods')->nullOnDelete();
        });

        $periodIds = DB::table('payroll_periods')->pluck('id', 'name');
        DB::table('standalone_payroll_calculations')->whereNull('payroll_period_id')->orderBy('id')->get(['id', 'period_name'])->each(function ($calculation) use ($periodIds) {
            if ($periodIds->has($calculation->period_name)) {
                DB::table('standalone_payroll_calculations')->where('id', $calculation->id)->update([
                    'payroll_period_id' => $periodIds->get($calculation->period_name),
                ]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('payroll_period_id');
        });
    }
};
