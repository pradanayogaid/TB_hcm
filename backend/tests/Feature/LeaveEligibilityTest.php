<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\LeaveType;
use App\Models\Position;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class LeaveEligibilityTest extends TestCase
{
    use RefreshDatabase;

    private Position $position;

    private int $employeeNumber = 0;

    protected function setUp(): void
    {
        parent::setUp();

        $division = Division::create(['name' => 'Test Division']);
        $department = Department::create([
            'division_id' => $division->id,
            'name' => 'Test Department',
        ]);
        $this->position = Position::create([
            'department_id' => $department->id,
            'title' => 'Test Position',
            'level' => 'Staff',
        ]);

        $this->travelTo(Carbon::parse('2026-12-24 12:00:00', 'Asia/Jakarta'));
    }

    public function test_all_roles_have_no_leave_quota_before_three_months_even_if_a_custom_quota_exists(): void
    {
        foreach (['admin', 'hrd', 'finance', 'manajemen', 'karyawan'] as $role) {
            [$user, $employee] = $this->createEmployee('2026-10-01', $role);
            LeaveBalance::create([
                'employee_id' => $employee->id,
                'year' => 2026,
                'quota' => 20,
            ]);

            $response = $this->actingAs($user)->getJson('/api/leaves-hcm');

            $response->assertOk();
            $balance = collect($response->json('balances'))->firstWhere('emp', $employee->code);
            $this->assertSame(0, $balance['quota'], "Role {$role} received leave quota before three months.");
            $this->assertSame(0, $balance['remaining']);
        }
    }

    public function test_employee_receives_twelve_days_on_the_three_month_anniversary(): void
    {
        [$user, $employee] = $this->createEmployee('2026-09-24');

        $response = $this->actingAs($user)->getJson('/api/leaves-hcm');

        $response->assertOk();
        $balance = collect($response->json('balances'))->firstWhere('emp', $employee->code);
        $this->assertSame(12, $balance['quota']);
        $this->assertSame(12, $balance['remaining']);
    }

    public function test_balance_deducting_leave_cannot_be_submitted_before_three_months_even_for_a_future_leave_date(): void
    {
        [$user] = $this->createEmployee('2026-10-01');
        $annualLeave = LeaveType::where('name', 'Cuti Tahunan')->firstOrFail();

        $this->actingAs($user)->postJson('/api/leaves', [
            'leave_type_id' => $annualLeave->id,
            'start_date' => '2027-01-04',
            'end_date' => '2027-01-04',
            'reason' => 'Uji masa tunggu cuti',
        ])->assertUnprocessable()
            ->assertJsonPath('message', 'Pengajuan cuti yang memotong saldo hanya dapat dibuat setelah masa kerja 3 bulan.');
    }

    public function test_internship_quota_remains_zero_after_three_months(): void
    {
        [$user, $employee] = $this->createEmployee('2026-09-24', 'karyawan', 'Magang');

        $response = $this->actingAs($user)->getJson('/api/leaves-hcm');

        $response->assertOk();
        $balance = collect($response->json('balances'))->firstWhere('emp', $employee->code);
        $this->assertSame(0, $balance['quota']);
    }

    private function createEmployee(string $joinDate, string $role = 'karyawan', string $employmentType = 'Tetap'): array
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => $role, 'is_active' => true])->save();

        $employee = Employee::create([
            'code' => 'TEST-'.str_pad((string) ++$this->employeeNumber, 3, '0', STR_PAD_LEFT),
            'user_id' => $user->id,
            'position_id' => $this->position->id,
            'name' => $user->name,
            'email' => $user->email,
            'join_date' => $joinDate,
            'employment_type' => $employmentType,
            'status' => 'Aktif',
        ]);

        return [$user, $employee];
    }
}
