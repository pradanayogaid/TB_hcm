<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class UnclosedAttendanceReviewTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function setupAttendance(): array
    {
        Carbon::setTestNow('2026-12-26 09:00:00');
        $user = User::factory()->create();
        $user->forceFill(['role' => 'hrd', 'is_active' => true])->save();
        $employee = Employee::create([
            'code' => 'REVIEW-001', 'name' => 'Karyawan Review', 'email' => 'review@example.com',
            'join_date' => '2020-01-01', 'employment_type' => 'Tetap', 'status' => 'Aktif',
        ]);
        $attendance = Attendance::create([
            'employee_id' => $employee->id, 'date' => '2026-12-25',
            'clock_in' => '08:00', 'clock_out' => null, 'late_minutes' => 0,
        ]);
        return [$user, $attendance];
    }

    public function test_rejected_missing_clock_out_is_not_counted_as_present(): void
    {
        [$user, $attendance] = $this->setupAttendance();
        $result = $this->actingAs($user)->getJson('/api/attendance?month=2026-12')->assertOk();
        $correction = collect($result->json('corrections'))->firstWhere('type', 'Lupa Absen Pulang');
        $this->assertNotNull($correction);
        $this->assertSame('Menunggu', $attendance->fresh()->review_status);

        $this->actingAs($user)->putJson('/api/corrections/'.$correction['id'], ['status' => 'Ditolak'])->assertNoContent();
        $this->assertSame('Ditolak', $attendance->fresh()->review_status);
        $year = $this->actingAs($user)->getJson('/api/attendance/annual?year=2026')->assertOk();
        $row = collect($year->json('employees'))->firstWhere('code', 'REVIEW-001');
        $this->assertSame(0, $row['total_present']);
    }

    public function test_approved_missing_clock_out_restores_valid_attendance(): void
    {
        [$user, $attendance] = $this->setupAttendance();
        $result = $this->actingAs($user)->getJson('/api/attendance?month=2026-12')->assertOk();
        $correction = collect($result->json('corrections'))->firstWhere('type', 'Lupa Absen Pulang');

        $this->actingAs($user)->putJson('/api/corrections/'.$correction['id'], ['status' => 'Disetujui'])
            ->assertUnprocessable();
        $this->actingAs($user)->putJson('/api/corrections/'.$correction['id'], [
            'status' => 'Disetujui', 'clock_out' => '17:00',
        ])->assertNoContent();
        $this->assertSame('Valid', $attendance->fresh()->review_status);
        $this->assertSame('17:00', $attendance->fresh()->clock_out);
    }
}
