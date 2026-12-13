<?php

namespace App\Services;

use App\Models\ApprovalFlow;
use App\Models\ApprovalStep;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

/**
 * Mesin persetujuan generik. Dipakai cuti dulu; lembur, timesheet, gaji, rekrutmen menyusul
 * dengan memanggil start() saat pengajuan dibuat dan decide() saat diputuskan.
 * Panggil decide() di dalam DB::transaction dengan baris pengajuan yang sudah di-lock.
 */
class ApprovalService
{
    public const LEAVE = 'Cuti & Izin';

    // dipakai jika flow di approval_flows tidak ada atau Nonaktif
    private const DEFAULT_FLOWS = [
        'Cuti & Izin' => ['Atasan Langsung', 'HRD'],
        'Lembur' => ['Atasan Langsung', 'HRD', 'Finance'],
        'Timesheet' => ['Project Manager', 'HRD'],
        'Penggajian' => ['HRD', 'Finance', 'Manajemen'],
        'Rekrutmen' => ['HRD', 'User Departemen', 'Direktur'],
    ];

    public function labels(string $type): array
    {
        $flow = ApprovalFlow::where('type', $type)->where('status', 'Aktif')->first();
        $labels = $flow ? array_values(array_filter([$flow->level1, $flow->level2, $flow->level3])) : [];

        return $labels ?: (self::DEFAULT_FLOWS[$type] ?? ['HRD']);
    }

    // buat langkah persetujuan untuk pengajuan baru
    public function start(Model $subject, Employee $requester, string $type): void
    {
        $rows = [];
        foreach ($this->labels($type) as $i => $label) {
            // pemohon tanpa atasan langsung: langkah atasan dilewati
            $skip = $label === 'Atasan Langsung' && ! $requester->manager_id;
            $rows[] = ['level' => $i + 1, 'label' => $label, 'status' => $skip ? 'Dilewati' : 'Menunggu'];
        }
        if (! collect($rows)->contains('status', 'Menunggu')) {
            $rows[] = ['level' => count($rows) + 1, 'label' => 'HRD', 'status' => 'Menunggu'];
        }
        foreach ($rows as $row) {
            ApprovalStep::create($row + ['approvable_type' => $subject->getMorphClass(), 'approvable_id' => $subject->getKey()]);
        }
        $this->syncLevel($subject);
    }

    // langkah yang masih menunggu, urut level
    public function pending(Model $subject): Collection
    {
        return $this->query($subject)->where('status', 'Menunggu')->orderBy('level')->get();
    }

    /**
     * Langkah yang boleh dikerjakan $user, atau null.
     * Hanya langkah paling awal yang boleh dikerjakan; HRD/admin boleh melompat
     * ke langkah HRD (langkah sebelumnya ditandai Dilewati).
     */
    public function actionable(Collection $pending, User $user, ?int $meId, Employee $requester): ?ApprovalStep
    {
        $step = $pending->first(fn ($s) => $this->matches($s->label, $user, $meId, $requester));
        if (! $step) {
            return null;
        }
        $isHr = in_array($user->role, ['admin', 'hrd'], true);

        return ($step->is($pending->first()) || $isHr) ? $step : null;
    }

    /** Hasil: 'pending' (masih ada langkah), 'approved' (semua selesai), 'rejected'. */
    public function decide(Model $subject, Employee $requester, User $user, ?int $meId, bool $approve, ?string $note, string $type): string
    {
        abort_if($requester->id === $meId, 403, 'Tidak bisa memutuskan pengajuan sendiri.');

        if (! $this->query($subject)->exists()) {
            $this->start($subject, $requester, $type);   // pengajuan lama yang belum punya langkah
        }
        $pending = $this->pending($subject);
        abort_if($pending->isEmpty(), 422, 'Pengajuan sudah diputuskan.');

        $step = $this->actionable($pending, $user, $meId, $requester);
        abort_unless($step, 403, 'Bukan giliran Anda untuk memutuskan.');

        $now = now('Asia/Jakarta');
        foreach ($pending->where('level', '<', $step->level) as $skipped) {
            $skipped->update(['status' => 'Dilewati', 'decided_by' => $user->id, 'decided_at' => $now, 'note' => 'Dilewati oleh HRD']);
        }
        $step->update(['status' => $approve ? 'Disetujui' : 'Ditolak', 'decided_by' => $user->id, 'decided_at' => $now, 'note' => $note]);

        if (! $approve) {
            $this->query($subject)->where('status', 'Menunggu')->update(['status' => 'Dibatalkan']);
            $this->syncLevel($subject);

            return 'rejected';
        }
        $this->syncLevel($subject);

        return $this->pending($subject)->isEmpty() ? 'approved' : 'pending';
    }

    // siapa yang cocok dengan label penyetuju
    private function matches(string $label, User $user, ?int $meId, Employee $requester): bool
    {
        return match ($label) {
            'Atasan Langsung' => $meId && $requester->manager_id === $meId,
            'Finance' => $user->role === 'finance',
            'Manajemen', 'Direktur' => $user->role === 'manajemen',
            // HRD; Project Manager dan User Departemen sementara jatuh ke HRD (menunggu integrasi PROJECT)
            default => in_array($user->role, ['admin', 'hrd'], true),
        };
    }

    // cermin ke kolom current_level pada pengajuan (jika ada), tanpa memicu audit
    private function syncLevel(Model $subject): void
    {
        if (! array_key_exists('current_level', $subject->getAttributes())) {
            return;
        }
        $level = $this->pending($subject)->first()?->level ?? $this->query($subject)->max('level');
        $subject->forceFill(['current_level' => $level])->saveQuietly();
    }

    private function query(Model $subject)
    {
        return ApprovalStep::where('approvable_type', $subject->getMorphClass())->where('approvable_id', $subject->getKey());
    }
}
