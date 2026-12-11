<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $base = function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->timestamps();
        };
        Schema::create('employee_documents', function (Blueprint $t) use ($base) {
            $base($t);
            $t->string('type', 100);
            $t->string('number', 100)->nullable();
            $t->string('path');
            $t->string('status', 30)->default('Menunggu');
        });
        Schema::create('employee_contracts', function (Blueprint $t) use ($base) {
            $base($t);
            $t->string('number', 100)->unique();
            $t->string('employment_type', 20);
            $t->date('start_date');
            $t->date('end_date')->nullable();
        });
        Schema::create('employee_histories', function (Blueprint $t) use ($base) {
            $base($t);
            $t->date('date');
            $t->string('type', 30);
            $t->string('position_name');
            $t->string('department_name');
            $t->string('note', 500)->nullable();
        });
        Schema::create('employee_processes', function (Blueprint $t) use ($base) {
            $base($t);
            $t->string('type', 20); // onboarding | offboarding
            $t->date('date');
            $t->string('reason')->nullable();
            $t->json('checklist');
            $t->string('status', 20)->default('Menunggu');
        });
    }

    public function down(): void
    {
        foreach (['documents', 'contracts', 'histories', 'processes'] as $name) {
            Schema::dropIfExists('employee_'.$name);
        }
    }
};
