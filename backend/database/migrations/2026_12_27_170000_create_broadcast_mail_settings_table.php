<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('broadcast_mail_settings', function (Blueprint $table) {
            $table->id();
            $table->string('sender_email')->nullable();
            $table->text('app_password_ciphertext')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('broadcast_mail_settings');
    }
};
