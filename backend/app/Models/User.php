<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, Auditable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function roleDefinition(): BelongsTo
    {
        return $this->belongsTo(AccessRole::class, 'role', 'key');
    }

    public function hasHcmPermission(string $permission): bool
    {
        return $this->role === 'admin' || in_array($permission, $this->roleDefinition?->permissions ?? [], true);
    }

    public function hasAnyHcmPermission(array $permissions): bool
    {
        return collect($permissions)->contains(fn (string $permission) => $this->hasHcmPermission($permission));
    }
}
