<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('action', 20);          // tambah, ubah
            $t->string('subject_type', 40);    // Employee, Department, dst
            $t->unsignedBigInteger('subject_id');
            $t->string('label');               // nama data saat kejadian
            $t->json('changes');
            $t->string('ip', 45)->nullable();
            $t->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
