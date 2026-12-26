<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->unsignedInteger('total_ws')->default(0);
            $table->unsignedInteger('total_lk')->default(0);
            $table->unsignedInteger('total_lp')->default(0);
            $table->unsignedInteger('total_late')->default(0);
            $table->decimal('total_spr', 10, 1)->default(0);
            $table->decimal('total_overtime', 8, 1)->default(0);
            $table->decimal('total_tb', 8, 1)->default(0);
            $table->decimal('total_kkb', 8, 1)->default(0);
            $table->string('status', 20)->default('Draft');
        });
    }

    public function down(): void
    {
        Schema::table('standalone_payroll_calculations', function (Blueprint $table) {
            $table->dropColumn([
                'total_ws', 'total_lk', 'total_lp', 'total_late', 'total_spr',
                'total_overtime', 'total_tb', 'total_kkb', 'status',
            ]);
        });
    }
};
