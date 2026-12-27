<?php

use App\Models\AccessRole;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $role = AccessRole::where('key', 'karyawan')->first();
        if ($role) {
            $role->update(['permissions' => array_values(array_diff($role->permissions ?? [], ['attendance-recap']))]);
        }
    }

    public function down(): void
    {
        $role = AccessRole::where('key', 'karyawan')->first();
        if ($role) {
            $role->update(['permissions' => array_values(array_unique([...($role->permissions ?? []), 'attendance-recap']))]);
        }
    }
};
