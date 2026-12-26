<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_tax_brackets', function (Blueprint $table) {
            $table->id();
            $table->decimal('lower_amount', 14, 2)->default(0);
            $table->decimal('upper_amount', 14, 2)->nullable();
            $table->decimal('rate', 5, 2);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        DB::table('payroll_tax_brackets')->insert([
            'lower_amount' => 0,
            'upper_amount' => 60000000,
            'rate' => 5,
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_tax_brackets');
    }
};
