<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Employee;
use App\Services\ApprovalService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Bagian yang sama untuk pengajuan berpersetujuan (lembur, timesheet): lingkup data, keputusan, batal. */
trait HandlesApprovalRequests
{
    private const TZ = 'Asia/Jakarta';

    protected function meOf(Request $request): ?Employee
    {
        return Employee::where('user_id', $request->user()->id)->first();
    }

    protected function isHr(Request $request): bool
    {
        return $request->user()->hasHcmPermission('overtime-approval');
    }

    // null = boleh melihat semua; selain itu id karyawan diri sendiri + bawahan langsung
    protected function visibleIds(Request $request, ?Employee $me, array $allRoles): ?Collection
    {
        if ($request->user()->hasHcmPermission('overtime-approval')) {
            return null;
        }

        return Employee::where('id', $me?->id ?? 0)->orWhere('manager_id', $me?->id ?? 0)->pluck('id');
    }

    // karyawan yang diajukan: diri sendiri, atau karyawan lain khusus HRD/admin
    protected function targetEmployee(Request $request, ?int $employeeId, ?Employee $me): Employee
    {
        if ($employeeId && $employeeId !== $me?->id) {
            abort_unless($this->isHr($request), 403, 'Hanya HRD yang bisa mengajukan untuk karyawan lain.');

            return Employee::findOrFail($employeeId);
        }
        abort_unless($me, 422, 'Akun ini tidak terhubung ke data karyawan.');

        return $me;
    }

    // "YYYY-MM" -> [awal bulan, akhir bulan]
    protected function monthRange(?string $month): array
    {
        $m = Carbon::createFromFormat('Y-m-d', ($month ?: now(self::TZ)->format('Y-m')).'-01', self::TZ);

        return [$m->copy()->startOfMonth()->toDateString(), $m->copy()->endOfMonth()->toDateString()];
    }

    protected function day(string $ymd): Carbon
    {
        return Carbon::createFromFormat('Y-m-d', $ymd, self::TZ)->startOfDay();
    }

    // tandai langkah yang menunggu dan apakah pengguna ini boleh memutuskannya
    protected function markDecidable(Collection $rows, ApprovalService $approvals, Request $request, ?Employee $me): void
    {
        $rows->each(function ($r) use ($approvals, $request, $me) {
            $pending = $r->steps->where('status', 'Menunggu')->sortBy('level')->values();
            $r->setAttribute('pending_label', $pending->first()?->label);
            $r->setAttribute('can_decide', $r->status === 'Menunggu' && $r->employee_id !== $me?->id
                && $approvals->actionable($pending, $request->user(), $me?->id, $r->employee, $r) !== null);
        });
    }

    protected function decideRequest(Request $request, Model $model, ApprovalService $approvals, string $flow): void
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
            'note' => ['nullable', 'string', 'max:300'],
        ]);
        $user = $request->user();
        $meId = Employee::where('user_id', $user->id)->value('id');

        DB::transaction(function () use ($model, $data, $user, $meId, $approvals, $flow) {
            $row = $model->newQuery()->whereKey($model->getKey())->lockForUpdate()->firstOrFail();
            $employee = $row->employee;

            abort_if($employee->id === $meId, 403, 'Tidak bisa memutuskan pengajuan sendiri.');
            abort_if($row->status !== 'Menunggu', 422, 'Pengajuan sudah diputuskan.');

            $result = $approvals->decide($row, $employee, $user, $meId, $data['status'] === 'Disetujui', $data['note'] ?? null, $flow);

            $row->decision_note = $data['note'] ?? $row->decision_note;
            if ($result === 'rejected') {
                $row->status = 'Ditolak';
            } elseif ($result === 'approved') {
                $row->status = 'Disetujui';
            }
            $row->save();
        });
    }

    protected function cancelRequest(Request $request, Model $model): void
    {
        $meId = Employee::where('user_id', $request->user()->id)->value('id');
        abort_unless($this->isHr($request) || $model->employee_id === $meId, 403, 'Bukan pengajuan Anda.');
        abort_if($model->status !== 'Menunggu', 422, 'Hanya pengajuan yang menunggu yang bisa dibatalkan.');
        $model->update(['status' => 'Dibatalkan']);
        $model->steps()->where('status', 'Menunggu')->update(['status' => 'Dibatalkan']);
    }

    protected function nextNumber(string $modelClass, string $prefix): string
    {
        $last = $modelClass::where('number', 'like', $prefix.'%')->orderByDesc('number')->value('number');

        return $prefix.str_pad(($last ? (int) substr($last, strlen($prefix)) : 0) + 1, 3, '0', STR_PAD_LEFT);
    }

    // karyawan aktif untuk pilihan form (hanya HRD/admin)
    protected function employeeChoices(Request $request): Collection
    {
        return $this->isHr($request) ? Employee::where('status', 'Aktif')->orderBy('code')->get(['id', 'code', 'name']) : collect();
    }
}
