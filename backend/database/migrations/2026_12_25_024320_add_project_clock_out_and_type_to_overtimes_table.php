<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('overtimes', function (Blueprint $table) {
            $table->string('project', 20)->nullable()->after('work_date');
            $table->string('clock_out', 5)->nullable()->after('project');
            $table->string('overtime_type', 30)->nullable()->after('hours');
        });
    }

    public function down(): void
    {
        Schema::table('overtimes', function (Blueprint $table) {
            $table->dropColumn(['project', 'clock_out', 'overtime_type']);
        });
    }
};
