<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\AttendanceCorrection;
use Illuminate\Support\Facades\DB;

class AttendanceReviewService
{
    public function queueUnclosed(): void
    {
        Attendance::query()
            ->whereDate('date', '<', now('Asia/Jakarta')->toDateString())
            ->whereNull('clock_out')
            ->where('review_status', 'Valid')
            ->with('shift:id,start_time,end_time')
            ->chunkById(100, function ($rows) {
                foreach ($rows as $row) {
                    // Shift malam masih dapat berakhir pada hari berikutnya.
                    if ($row->shift && $row->shift->end_time < $row->shift->start_time
                        && $row->date === now('Asia/Jakarta')->subDay()->toDateString()
                        && now('Asia/Jakarta')->format('H:i') < substr($row->shift->end_time, 0, 5)) {
                        continue;
                    }
                    DB::transaction(function () use ($row) {
                        $updated = Attendance::query()->whereKey($row->id)->whereNull('clock_out')
                            ->where('review_status', 'Valid')->update(['review_status' => 'Menunggu']);
                        if (! $updated) return;
                        AttendanceCorrection::firstOrCreate(
                            ['attendance_id' => $row->id, 'type' => 'Lupa Absen Pulang'],
                            [
                                'employee_id' => $row->employee_id,
                                'shift_id' => $row->shift_id,
                                'date' => $row->date,
                                'clock_in' => $row->clock_in ?: '00:00',
                                'clock_out' => null,
                                'reason' => 'Absen pulang belum tercatat hingga hari berganti.',
                                'status' => 'Menunggu',
                            ]
                        );
                    });
                }
            });
    }
}
