<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\Position;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LeaveDocumentTest extends TestCase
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
        Storage::fake('local');
    }

    public function test_required_pdf_is_saved_and_only_hrd_or_owner_can_view_it(): void
    {
        [$user] = $this->createEmployee();
        $data = $this->leaveData();

        $this->actingAs($user)
            ->postJson('/api/leaves', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('document');

        $response = $this->actingAs($user)->post('/api/leaves', $data + [
            'document' => UploadedFile::fake()->create('surat-dokter.pdf', 10, 'application/pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertCreated()->assertJsonMissingPath('document_path');
        $leave = LeaveRequest::findOrFail($response->json('id'));
        Storage::disk('local')->assertExists($leave->document_path);

        $this->actingAs($user)
            ->get('/api/leaves/'.$leave->id.'/document')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $hrd = $this->userWithRole('hrd');
        $this->actingAs($hrd)
            ->get('/api/leaves/'.$leave->id.'/document')
            ->assertOk();

        $this->actingAs($hrd)
            ->getJson('/api/leaves-hcm')
            ->assertOk()
            ->assertJsonPath('leaves.0.documentName', 'surat-dokter.pdf');

        [$financeUser, $financeEmployee] = $this->createEmployee('finance');
        $leave->employee->update(['manager_id' => $financeEmployee->id]);
        $this->actingAs($financeUser)
            ->getJson('/api/leaves/'.$leave->id.'/document')
            ->assertOk();

        $this->actingAs($financeUser)
            ->getJson('/api/leaves-hcm')
            ->assertOk()
            ->assertJsonPath('leaves.0.documentName', 'surat-dokter.pdf');

        foreach (['hrd', 'admin', 'manajemen'] as $role) {
            $this->actingAs($this->userWithRole($role))
                ->getJson('/api/leaves/'.$leave->id.'/document')
                ->assertOk();
        }

        [$unrelatedUser] = $this->createEmployee();
        $this->actingAs($unrelatedUser)
            ->getJson('/api/leaves/'.$leave->id.'/document')
            ->assertForbidden();
    }

    public function test_image_documents_are_accepted_and_other_file_types_are_rejected(): void
    {
        [$user] = $this->createEmployee();
        $data = $this->leaveData();

        $response = $this->actingAs($user)->post('/api/leaves', $data + [
            'document' => UploadedFile::fake()->create('surat-dokter.png', 10, 'image/png'),
        ], ['Accept' => 'application/json']);

        $response->assertCreated();

        $otherUser = $this->createEmployee()[0];
        $this->actingAs($otherUser)->post('/api/leaves', $data + [
            'document' => UploadedFile::fake()->create('catatan.txt', 10, 'text/plain'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('document');
    }

    private function leaveData(): array
    {
        return [
            'type' => 'Cuti Sakit',
            'start_date' => '2026-12-28',
            'end_date' => '2026-12-28',
            'reason' => 'Pemeriksaan kesehatan',
        ];
    }

    private function createEmployee(string $role = 'karyawan'): array
    {
        $user = $this->userWithRole($role);

        $employee = Employee::create([
            'code' => 'TEST-'.str_pad((string) ++$this->employeeNumber, 3, '0', STR_PAD_LEFT),
            'user_id' => $user->id,
            'position_id' => $this->position->id,
            'name' => $user->name,
            'email' => $user->email,
            'join_date' => '2025-01-01',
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
