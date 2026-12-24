<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('attendance_corrections', 'shift_id')) {
            Schema::table('attendance_corrections', function (Blueprint $table) {
                $table->foreignId('shift_id')->nullable()->after('employee_id')->constrained()->nullOnDelete();
            });
        }

        DB::table('attendance_corrections')->whereNull('shift_id')->orderBy('id')->get(['id', 'employee_id'])->each(function ($correction) {
            $shiftId = DB::table('employees')->where('id', $correction->employee_id)->value('shift_id');
            if ($shiftId) {
                DB::table('attendance_corrections')->where('id', $correction->id)->update(['shift_id' => $shiftId]);
            }
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('attendance_corrections', 'shift_id')) {
            Schema::table('attendance_corrections', function (Blueprint $table) {
                $table->dropConstrainedForeignId('shift_id');
            });
        }
    }
};
