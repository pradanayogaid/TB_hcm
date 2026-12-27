<?php

use App\Models\AccessRole;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $roles = AccessRole::all();
        // Bersihkan preset hanya pada instalasi awal yang masih kosong, jangan hapus role yang sudah dipakai tim.
        if ($roles->isNotEmpty() && $roles->every(fn (AccessRole $role) => $role->is_system) && User::count() <= 1) {
            AccessRole::query()->delete();
        }
    }

    public function down(): void
    {
        // Role preset tidak dibuat kembali; admin membuat role sesuai kebijakan masing-masing.
    }
};
