<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\PayrollBatch;
use App\Models\PayrollPeriod;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PayrollBatchService
{
    public function create(PayrollPeriod $period, User $user, ApprovalService $approvals): PayrollBatch
    {
        return DB::transaction(function () use ($period, $user, $approvals) {
            $period = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();

            abort_unless($period->status === 'Dihitung', 422,
                'Payroll periode harus dihitung melalui modul ERP HRD terlebih dahulu.');

            abort_if(PayrollBatch::where('payroll_period_id', $period->id)->exists(),
                422, 'Snapshot periode sudah tersedia.');

            $employee = Employee::where('user_id', $user->id)->first();
            abort_unless($employee, 422,
                'Akun pembuat batch harus terhubung dengan data karyawan.');

            $pendingAdjustments = DB::table('salary_adjustments')
                ->where('payroll_period_id', $period->id)
                ->where('status', 'Menunggu')->exists();

            $pendingTimesheets = DB::table('timesheets')
                ->whereYear('work_date', $period->year)
                ->whereMonth('work_date', $period->month)
                ->where('status', 'Menunggu')->exists();

            $pendingOvertime = DB::table('overtimes')
                ->whereYear('work_date', $period->year)
                ->whereMonth('work_date', $period->month)
                ->where('status', 'Menunggu')->exists();

            abort_if($pendingAdjustments || $pendingTimesheets || $pendingOvertime,
                422, 'Selesaikan approval timesheet, lembur dan penyesuaian terlebih dahulu.');

            $activeProjectCodes = Project::where('status', 'Aktif')->pluck('code');

            $unknownProjects = DB::table('timesheets')
                ->whereYear('work_date', $period->year)
                ->whereMonth('work_date', $period->month)
                ->where('status', 'Disetujui')
                ->where(function ($query) use ($activeProjectCodes) {
                    $query->whereNull('project')
                        ->orWhere('project', '')
                        ->orWhereNotIn('project', $activeProjectCodes);
                })
                ->pluck('project')->unique()->values()->all();

            abort_if($unknownProjects, 422,
                'Ada timesheet dengan kode proyek tidak valid: '.implode(', ', $unknownProjects));

            $items = $period->items()->with('lines', 'employee')->get();
            abort_if($items->isEmpty(), 422, 'Belum ada detail payroll.');

            $negative = $items->filter(fn ($item) => (int) $item->net < 0);
            abort_if($negative->isNotEmpty(), 422, 'Terdapat netto negatif.');

            $batch = PayrollBatch::create([
                'payroll_period_id' => $period->id,
                'number' => 'PAY-'.str_replace('-', '', $period->year.'-'.$period->month).'-'.Str::upper(Str::random(5)),
                'status' => 'Direview',
                'posting_status' => 'Belum dikirim',
                'created_by' => $user->id,
                'submitted_at' => now(),
            ]);

            $batch->events()->create([
                'event' => 'Snapshot payroll dibuat',
                'from_status' => 'Dihitung',
                'to_status' => 'Direview',
                'note' => 'Snapshot menggunakan payroll items ERP HRD.',
                'performed_by' => $user->id,
            ]);

            $projects = Project::where('status', 'Aktif')->get()->keyBy('code');
            $timesheets = DB::table('timesheets')
                ->where('status', 'Disetujui')
                ->whereYear('work_date', $period->year)
                ->whereMonth('work_date', $period->month)
                ->get()
                ->groupBy('employee_id');

            foreach ($items as $item) {
                $employeeTimes = $timesheets->get($item->employee_id, collect());
                $hoursByProject = $employeeTimes->groupBy('project')
                    ->map(fn ($rows) => (float) $rows->sum('hours'));

                $totalHours = (float) $hoursByProject->sum();
                $basisHours = max(160, $totalHours);

                abort_if(
                    $item->employer_contribution === null,
                    422,
                    'Snapshot kontribusi perusahaan belum tersedia untuk payroll item karyawan ID '.$item->employee_id.'.'
                );

                $employer = (int) $item->employer_contribution;
                $cost = (int) $item->gross + $employer;
                $allocated = 0;

                foreach ($hoursByProject as $code => $hours) {
                    if ($code === 'INT-2026') {
                        continue;
                    }

                    $amount = (int) round($cost * $hours / $basisHours);
                    $allocated += $amount;

                    $batch->allocations()->create([
                        'payroll_item_id' => $item->id,
                        'employee_id' => $item->employee_id,
                        'project_id' => $projects[$code]->id,
                        'project_code' => $code,
                        'hours' => $hours,
                        'amount' => $amount,
                    ]);
                }

                $internalHours = max(0, $basisHours - (float) $hoursByProject
                    ->reject(fn ($hours, $code) => $code === 'INT-2026')->sum());

                $internal = $projects->get('INT-2026');
                abort_unless($internal, 422, 'Master proyek INT-2026 tidak tersedia atau tidak aktif.');

                $batch->allocations()->create([
                    'payroll_item_id' => $item->id,
                    'employee_id' => $item->employee_id,
                    'project_id' => $internal->id,
                    'project_code' => 'INT-2026',
                    'hours' => $internalHours,
                    'amount' => $cost - $allocated,
                ]);
            }

            // Buat approval steps sebelum transaksi selesai agar batch tidak tanpa antrean persetujuan.
            $approvals->start($batch, $employee, 'Payroll Batch');

            $period->update(['status' => 'Direview']);

            return $batch->load('allocations', 'events', 'approvalSteps');
        });
    }
}
