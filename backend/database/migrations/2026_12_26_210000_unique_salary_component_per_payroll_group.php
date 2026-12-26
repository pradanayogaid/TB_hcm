<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('salary_components', function (Blueprint $table) {
            $table->dropUnique(['name']);
            $table->unique(['name', 'payroll_group']);
        });
    }

    public function down(): void
    {
        Schema::table('salary_components', function (Blueprint $table) {
            $table->dropUnique(['name', 'payroll_group']);
            $table->unique('name');
        });
    }
};
