<?php

namespace App\Http\Controllers;

use App\Models\PayrollBatch;
use App\Models\PayrollPeriod;
use Illuminate\Support\Facades\DB;
use App\Services\ApprovalService;
use App\Models\Employee;
use App\Services\PayrollBatchService;
use Illuminate\Http\Request;

class PayrollBatchController extends Controller
{
    public function index(Request $request, ApprovalService $approvals)
    {
        $query = PayrollBatch::with([
            'period:id,name,year,month,status',
            'creator:id,name',
            'approvalSteps',
        ])->withCount('allocations')->latest();

        if ($request->filled('period_id')) {
            $query->where('payroll_period_id', $request->integer('period_id'));
        }

        $user = $request->user();

        $meId = Employee::where('user_id', $user->id)->value('id');

        return $query->limit(100)->get()->map(function ($batch) use (
            $user,
            $approvals,
            $meId
        ) {
            $requester = Employee::where(
                'user_id',
                $batch->creator?->id
            )->first();

            $steps = $batch->approvalSteps
                ->sortBy('level')
                ->values();

            $pending = $steps
                ->where('status', 'Menunggu')
                ->values();

            $actionable = $requester
                ? $approvals->actionable(
                    $pending,
                    $user,
                    $meId,
                    $requester,
                    $batch
                )
                : null;

            $batch->setAttribute(
                'approval_progress',
                $steps->map(fn ($step) => [
                    'level' => $step->level,
                    'label' => $step->label,
                    'status' => $step->status,
                    'decided_at' => $step->decided_at,
                ])->values()
            );

            $batch->setAttribute(
                'pending_approval',
                $pending->first()?->label
            );

            $batch->setAttribute(
                'can_decide',
                $actionable !== null && $batch->status === 'Direview'
            );

            return $batch;
        });
    }

    public function show(PayrollBatch $batch)
    {
        return $batch->load([
            'period',
            'creator:id,name',
            'allocations.employee:id,code,name',
            'allocations.project',
            'events.performer:id,name',
            'approvalSteps',
        ]);
    }

    public function store(
        Request $request,
        PayrollPeriod $period,
        PayrollBatchService $service,
        ApprovalService $approvals
    ) {
        $batch = $service->create($period, $request->user(), $approvals);

        return response()->json([
            'message' => 'Snapshot payroll berhasil dibuat.',
            'batch' => $batch,
        ], 201);
    }

    public function decide(
        Request $request,
        PayrollBatch $batch,
        ApprovalService $approvals
    ) {
        $data = $request->validate([
            'approve' => ['required', 'boolean'],
            'note' => ['nullable', 'string', 'max:300'],
        ]);

        return DB::transaction(function () use (
            $request,
            $batch,
            $approvals,
            $data
        ) {
            $batch = PayrollBatch::whereKey($batch->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $batch->status === 'Direview',
                422,
                'Batch tidak sedang menunggu persetujuan.'
            );

            $creator = $batch->creator;

            abort_unless(
                $creator,
                422,
                'Data pembuat batch tidak ditemukan.'
            );

            $requester = Employee::where(
                'user_id',
                $creator->id
            )->first();

            abort_unless(
                $requester,
                422,
                'Pembuat batch tidak terhubung dengan data karyawan.'
            );

            $meId = Employee::where(
                'user_id',
                $request->user()->id
            )->value('id');

            $result = $approvals->decide(
                $batch,
                $requester,
                $request->user(),
                $meId,
                (bool) $data['approve'],
                $data['note'] ?? null,
                'Payroll Batch'
            );

            $oldStatus = $batch->status;

            if ($result === 'approved') {
                $batch->update([
                    'status' => 'Disetujui',
                    'approved_at' => now(),
                ]);

                $batch->period()->update([
                    'status' => 'Disetujui',
                ]);
            } elseif ($result === 'rejected') {
                $batch->update([
                    'status' => 'Ditolak',
                ]);

                $batch->period()->update([
                    'status' => 'Ditolak',
                ]);
            }

            $batch->events()->create([
                'event' => $result === 'approved'
                    ? 'Payroll batch disetujui'
                    : ($result === 'rejected'
                        ? 'Payroll batch ditolak'
                        : 'Approval payroll batch'),
                'from_status' => $oldStatus,
                'to_status' => $batch->fresh()->status,
                'note' => $data['note'] ?? null,
                'performed_by' => $request->user()->id,
            ]);

            return [
                'message' => $result === 'approved'
                    ? 'Payroll batch disetujui seluruh tahap.'
                    : ($result === 'rejected'
                        ? 'Payroll batch ditolak.'
                        : 'Persetujuan tahap ini berhasil dicatat.'),
                'result' => $result,
                'batch' => $batch->fresh()->load(
                    'approvalSteps',
                    'events'
                ),
            ];
        });
    }

    public function postMock(Request $request, PayrollBatch $batch)
    {
        return DB::transaction(function () use ($request, $batch) {
            $batch = PayrollBatch::whereKey($batch->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $batch->status === 'Disetujui',
                422,
                'Batch harus disetujui seluruh tahap sebelum posting.'
            );

            abort_unless(
                $batch->posting_status === 'Belum dikirim',
                422,
                'Posting batch sudah pernah diproses.'
            );

            $reference = 'MOCK-PAY-'.$batch->period->year.'-'.str_pad(
                (string) $batch->period->month,
                2,
                '0',
                STR_PAD_LEFT
            );

            $batch->update([
                'posting_status' => 'POSTED (MOCK)',
                'posting_reference' => $reference,
                'posted_at' => now(),
            ]);

            $batch->events()->create([
                'event' => 'Payroll approved / allocation',
                'from_status' => 'Belum dikirim',
                'to_status' => 'POSTED (MOCK)',
                'reference' => $reference,
                'note' => 'Simulasi posting. Tidak membuat jurnal akuntansi sungguhan.',
                'performed_by' => $request->user()->id,
            ]);

            return [
                'message' => 'Posting simulasi berhasil.',
                'posting_status' => 'POSTED (MOCK)',
                'reference' => $reference,
            ];
        });
    }
}
