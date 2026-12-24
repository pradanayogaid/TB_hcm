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
            $table->dropUnique(['employee_id', 'date']);
            $table->foreignId('shift_id')->nullable()->after('employee_id')->constrained()->nullOnDelete();
        });
        DB::table('attendances')->whereNull('shift_id')->orderBy('id')->get(['id', 'employee_id'])->each(function ($attendance) {
            $shiftId = DB::table('employees')->where('id', $attendance->employee_id)->value('shift_id');
            if ($shiftId) {
                DB::table('attendances')->where('id', $attendance->id)->update(['shift_id' => $shiftId]);
            }
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->unique(['employee_id', 'date', 'shift_id']);
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            $table->dropUnique(['employee_id', 'date', 'shift_id']);
            $table->dropConstrainedForeignId('shift_id');
            $table->unique(['employee_id', 'date']);
        });
    }
};
