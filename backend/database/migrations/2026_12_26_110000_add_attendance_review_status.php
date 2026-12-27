<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            $table->string('review_status', 20)->default('Valid');
        });
        Schema::table('attendance_corrections', function (Blueprint $table) {
            $table->foreignId('attendance_id')->nullable()->constrained('attendances')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_corrections', fn (Blueprint $table) => $table->dropConstrainedForeignId('attendance_id'));
        Schema::table('attendances', fn (Blueprint $table) => $table->dropColumn('review_status'));
    }
};
