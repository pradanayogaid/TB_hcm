<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salary_component_employee', function (Blueprint $t) {
            $t->id();
            $t->foreignId('salary_component_id')->constrained('salary_components')->cascadeOnDelete();
            $t->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $t->timestamps();
            $t->unique(['salary_component_id', 'employee_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_component_employee');
    }
};
