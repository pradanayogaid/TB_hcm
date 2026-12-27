<?php

use App\Models\AccessRole;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['admin', 'hrd'] as $key) {
            $role = AccessRole::where('key', $key)->first();
            if ($role) {
                $role->update(['permissions' => array_values(array_unique([...($role->permissions ?? []), 'leave-approval']))]);
            }
        }
    }

    public function down(): void
    {
        foreach (['admin', 'hrd'] as $key) {
            $role = AccessRole::where('key', $key)->first();
            if ($role) {
                $role->update(['permissions' => array_values(array_diff($role->permissions ?? [], ['leave-approval']))]);
            }
        }
    }
};
