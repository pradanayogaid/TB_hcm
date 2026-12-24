<?php

namespace App\Models;

// catat otomatis setiap data dibuat/diubah oleh user yang login (seeder tidak ikut dicatat)
trait Auditable
{
    protected static function bootAuditable(): void
    {
        static::created(fn ($model) => $model->writeAudit('tambah', $model->getAttributes()));
        static::updated(fn ($model) => $model->writeAudit('ubah', $model->getChanges()));
        static::deleted(fn ($model) => $model->writeAudit('hapus', $model->getAttributes()));
    }

    private function writeAudit(string $action, array $attributes): void
    {
        if (! auth()->check()) {
            return;
        }

        $changes = [];
        foreach ($attributes as $key => $new) {
            if (in_array($key, ['id', 'created_at', 'updated_at', 'remember_token'])) {
                continue;
            }

            // nomor sensitif tidak pernah disalin ke log
            $secret = in_array($key, ['npwp', 'bpjs_number', 'bank_account', 'bank_account_number', 'password']);
            $old = $action === 'ubah' ? $this->getRawOriginal($key) : null;

            if ($action === 'tambah' && $new === null) {
                continue;
            }

            $changes[$key] = $secret
                ? ['lama' => $old === null ? null : '***', 'baru' => $new === null ? null : '***']
                : ['lama' => $old, 'baru' => $new];
        }

        if (! $changes) {
            return;
        }

        AuditLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'subject_type' => class_basename($this),
            'subject_id' => $this->getKey(),
            'label' => $this->name ?? $this->title ?? $this->type ?? '#'.$this->getKey(),
            'changes' => $changes,
            'ip' => request()->ip(),
        ]);
    }
}
