<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('coretax_status', 20)->nullable()->after('company');
            $table->string('bank_name', 100)->nullable()->after('bank_account');
            $table->text('bank_account_number')->nullable()->after('bank_name');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['coretax_status', 'bank_name', 'bank_account_number']);
        });
    }
};
