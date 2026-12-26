<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->decimal('location_qty', 11, 2)->default(0);
            $table->unsignedBigInteger('location_price')->default(0);
            $table->decimal('allowance_qty', 11, 2)->default(0);
            $table->unsignedBigInteger('allowance_price')->default(0);
            $table->decimal('company_qty', 11, 2)->default(0);
            $table->unsignedBigInteger('company_price')->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->dropColumn([
                'location_qty', 'location_price', 'allowance_qty', 'allowance_price', 'company_qty', 'company_price',
            ]);
        });
    }
};
