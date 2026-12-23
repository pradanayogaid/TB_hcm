<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('paklarings', function (Blueprint $table) {
            $table->string('recipient_email', 255)->nullable()->after('masa_kerja');
        });
    }

    public function down(): void
    {
        Schema::table('paklarings', function (Blueprint $table) {
            $table->dropColumn('recipient_email');
        });
    }
};
