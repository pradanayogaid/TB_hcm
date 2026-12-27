<?php

namespace App\Services;

use App\Models\ApprovalFlow;
use App\Models\ApprovalStep;
use App\Models\PayrollBatch;
use App\Models\Employee;
use App\Models\Project;
use App\Models\Timesheet;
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
        'Payroll Batch' => ['HRD', 'Finance', 'Manajemen'],
        'Rekrutmen' => ['HRD', 'User Departemen', 'Direktur'],
    ];

    public function labels(string $type): array
    {
        if ($type === 'Lembur') {
            return ['HRD'];
        }

        $flow = ApprovalFlow::where('type', $type)->where('status', 'Aktif')->first();
        $labels = $flow ? array_values(array_filter([$flow->level1, $flow->level2, $flow->level3])) : [];

        return $labels ?: (self::DEFAULT_FLOWS[$type] ?? ['HRD']);
    }

    // buat langkah persetujuan untuk pengajuan baru
    public function start(Model $subject, Employee $requester, string $type): void
    {
        // Idempotent: jangan membuat level approval ganda untuk dokumen yang sama.
        if ($this->query($subject)->exists()) {
            return;
        }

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
    public function actionable(
        Collection $pending,
        User $user,
        ?int $meId,
        Employee $requester,
        ?Model $subject = null
    ): ?ApprovalStep {
        $first = $pending->first();
        if (! $first) {
            return null;
        }

        // Normal flow: hanya approver pada level paling awal yang dapat bertindak.
        if ($this->matches($first->label, $user, $meId, $requester, $subject)) {
            return $first;
        }

        // Hak percepatan HRD hanya menuju level berlabel HRD, bukan label lain.
        $canSkipToHrd = $user->hasHcmPermission($this->permissionForSubject($subject));

        if ($canSkipToHrd) {
            return $pending->first(fn ($step) => $step->label === 'HRD');
        }

        return null;
    }

    /** Hasil: 'pending' (masih ada langkah), 'approved' (semua selesai), 'rejected'. */
    public function decide(Model $subject, Employee $requester, User $user, ?int $meId, bool $approve, ?string $note, string $type): string
    {
        $selfApprovalAllowed = $type === 'Payroll Batch'
            && $this->isPayrollBatchHrManager($subject, $user, $requester);

        abort_if(
            $requester->id === $meId && ! $selfApprovalAllowed,
            403,
            'Tidak bisa memutuskan pengajuan sendiri.'
        );

        if (! $this->query($subject)->exists()) {
            $this->start($subject, $requester, $type);   // pengajuan lama yang belum punya langkah
        }
        $pending = $this->pending($subject);
        abort_if($pending->isEmpty(), 422, 'Pengajuan sudah diputuskan.');

        $step = $this->actionable($pending, $user, $meId, $requester, $subject);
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
    private function matches(
        string $label,
        User $user,
        ?int $meId,
        Employee $requester,
        ?Model $subject = null
    ): bool {
        // Admin sistem dapat menangani tahap persetujuan apa pun yang sedang berjalan.
        if ($user->role === 'admin') {
            return true;
        }

        return match ($label) {
            'Atasan Langsung' => $meId !== null && (int) $requester->manager_id === $meId,
            'Project Manager' => $this->isProjectManager($subject, $user),
            'User Departemen' => $this->isDepartmentHead($requester, $user),
            'HRD', 'Finance', 'Manajemen', 'Direktur' => $user->hasHcmPermission($this->permissionForSubject($subject)),
            // Label yang tidak dikenal harus gagal tertutup, bukan otomatis menjadi HRD.
            default => false,
        };
    }

    private function permissionForSubject(?Model $subject): string
    {
        return match (true) {
            $subject instanceof \App\Models\Overtime, $subject instanceof Timesheet => 'overtime-approval',
            $subject instanceof \App\Models\LeaveRequest => 'leave-approval',
            default => 'salary-calc',
        };
    }


    private function isProjectManager(?Model $subject, User $user): bool
    {
        if (! $subject instanceof Timesheet || ! $subject->project) {
            return false;
        }

        $managerUserId = Project::where('code', $subject->project)
            ->value('manager_id');

        $managerEmployeeId = $managerUserId !== null ? (int) $managerUserId : null;
        $requesterEmployeeId = (int) $subject->employee_id;

        return $managerEmployeeId !== null
            && $managerEmployeeId !== $requesterEmployeeId
            && (int) Employee::whereKey($managerEmployeeId)->value('user_id') === (int) $user->id;
    }

    private function isDepartmentHead(Employee $requester, User $user): bool
    {
        $requester->loadMissing('position.department.head');
        $headUserId = $requester->position?->department?->head?->user_id;

        return $headUserId !== null && (int) $headUserId === (int) $user->id;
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
