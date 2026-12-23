<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('offering_letters', function (Blueprint $table) {
            $table->string('signature_path')->nullable()->after('rejection_reason');
            $table->timestamp('signed_at')->nullable()->after('signature_path');
        });
    }

    public function down(): void
    {
        Schema::table('offering_letters', function (Blueprint $table) {
            $table->dropColumn(['signature_path', 'signed_at']);
        });
    }
};
