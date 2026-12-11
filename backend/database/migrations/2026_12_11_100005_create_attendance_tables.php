<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shifts', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100);
            $t->time('start_time');
            $t->time('end_time');
            $t->unsignedSmallInteger('tolerance')->default(0);
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
        });
        Schema::create('work_locations', function (Blueprint $t) {
            $t->id();
            $t->string('name', 150);
            $t->decimal('latitude', 10, 7);
            $t->decimal('longitude', 10, 7);
            $t->unsignedInteger('radius');
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
        });
        Schema::table('employees', fn (Blueprint $t) => $t->foreignId('shift_id')->nullable()->constrained());
        Schema::create('attendances', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->string('clock_in', 5)->nullable();
            $t->string('clock_out', 5)->nullable();
            $t->unsignedInteger('late_minutes')->default(0);
            $t->string('location_name', 150)->nullable();
            $t->timestamps();
            $t->unique(['employee_id', 'date']);
        });
        Schema::create('attendance_corrections', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->string('clock_in', 5);
            $t->string('clock_out', 5)->nullable();
            $t->string('reason', 500);
            $t->string('status', 20)->default('Menunggu');
            $t->foreignId('decided_by')->nullable()->constrained('users');
            $t->timestamps();
        });
        DB::table('shifts')->insert(['name' => 'Reguler', 'start_time' => '08:00', 'end_time' => '17:00', 'tolerance' => 15]);
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_corrections');
        Schema::dropIfExists('attendances');
        Schema::table('employees', fn (Blueprint $t) => $t->dropConstrainedForeignId('shift_id'));
        Schema::dropIfExists('work_locations');
        Schema::dropIfExists('shifts');
    }
};
