<?php

namespace Tests\Feature;

use App\Models\LeaveType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LeaveTypeAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_hrd_can_create_a_leave_type(): void
    {
        $this->actingAs($this->userWithRole('hrd'))
            ->postJson('/api/leave-types', $this->leaveTypeData())
            ->assertNoContent();

        $this->assertDatabaseHas('leave_types', [
            'name' => 'Cuti Khusus Uji',
            'max_days' => 2,
            'paid' => true,
            'deducts_balance' => true,
            'calendar_days' => false,
            'status' => 'Aktif',
        ]);
    }

    public function test_only_hrd_can_create_or_update_leave_types(): void
    {
        $leaveType = LeaveType::create($this->leaveTypeData());

        foreach (['admin', 'finance', 'manajemen', 'karyawan'] as $role) {
            $this->actingAs($this->userWithRole($role))
                ->postJson('/api/leave-types', $this->leaveTypeData())
                ->assertForbidden();

            $this->putJson('/api/leave-types/'.$leaveType->id, $this->leaveTypeData())
                ->assertForbidden();
        }
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => $role, 'is_active' => true])->save();

        return $user;
    }

    private function leaveTypeData(): array
    {
        return [
            'name' => 'Cuti Khusus Uji',
            'max_days' => 2,
            'duration_note' => 'Maksimal 2 hari',
            'paid' => true,
            'doc_requirement' => 'Surat pendukung',
            'deducts_balance' => true,
            'calendar_days' => false,
            'status' => 'Aktif',
        ];
    }
}
