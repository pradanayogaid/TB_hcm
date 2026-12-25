<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\Overtime;
use App\Models\Position;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OvertimeTest extends TestCase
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
    }

    public function test_employee_overtime_hours_are_calculated_from_the_tb_clock_out_table(): void
    {
        [$user, $employee] = $this->createEmployee();
        $table = [
            '20:00' => 1.5,
            '20:30' => 2.0,
            '21:00' => 2.5,
            '21:30' => 3.0,
            '22:00' => 3.5,
            '22:30' => 4.0,
            '23:00' => 4.5,
            '23:30' => 5.0,
            '24:00' => 5.5,
        ];

        foreach ($table as $clockOut => $hours) {
            $response = $this->actingAs($user)->postJson('/api/overtimes', $this->overtimeData($employee, $clockOut));
            $response
                ->assertCreated()
                ->assertJsonPath('project', 'INT-2026')
                ->assertJsonPath('clock_out', $clockOut)
                ->assertJsonPath('overtime_type', 'TB')
                ->assertJsonPath('status', 'Menunggu');
            $this->assertEquals($hours, (float) $response->json('hours'));
        }

        $hcm = $this->actingAs($user)->getJson('/api/timesheets-hcm')->assertOk();
        $row = collect($hcm->json('overtimes'))->firstWhere('clock_out', '20:00');
        $this->assertSame('INT-2026', $row['project']);
        $this->assertSame('TB', $row['overtime_type']);
    }

    public function test_clock_out_after_the_tb_maximum_is_rejected(): void
    {
        [$user, $employee] = $this->createEmployee();

        $this->actingAs($user)->postJson('/api/overtimes', $this->overtimeData($employee, '24:30'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('clock_out');
    }

    public function test_hrd_manual_entry_is_approved_immediately_and_is_role_restricted(): void
    {
        [, $employee] = $this->createEmployee();
        $hrd = $this->userWithRole('hrd');
        $payload = $this->overtimeData($employee, '24:00');

        $response = $this->actingAs($hrd)->postJson('/api/overtimes/manual', $payload);

        $response->assertCreated()
            ->assertJsonPath('status', 'Disetujui')
            ->assertJsonPath('hours', 5.5)
            ->assertJsonPath('project', 'INT-2026');
        $this->assertSame(0, Overtime::findOrFail($response->json('id'))->steps()->count());

        $this->actingAs($employee->user)->postJson('/api/overtimes/manual', $payload)
            ->assertForbidden();
    }

    private function overtimeData(Employee $employee, string $clockOut): array
    {
        return [
            'emp' => $employee->code,
            'work_date' => '2026-12-24',
            'project' => 'INT-2026',
            'clock_out' => $clockOut,
            'reason' => 'Penyelesaian pekerjaan proyek',
        ];
    }

    private function createEmployee(): array
    {
        $user = $this->userWithRole('karyawan');
        $employee = Employee::create([
            'code' => 'TEST-'.str_pad((string) ++$this->employeeNumber, 3, '0', STR_PAD_LEFT),
            'user_id' => $user->id,
            'position_id' => $this->position->id,
            'name' => $user->name,
            'email' => $user->email,
            'join_date' => '2020-01-01',
            'employment_type' => 'Tetap',
            'status' => 'Aktif',
        ]);

        return [$user, $employee];
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => $role, 'is_active' => true])->save();

        return $user;
    }
}
