<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OvertimeCategoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware();
    }

    public function test_overtime_category_is_required(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/overtimes', [
                'work_date' => '2026-12-20',
                'hours' => 2,
                'reason' => 'Test kategori',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('overtime_type');
    }

    public function test_invalid_overtime_category_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/overtimes', [
                'work_date' => '2026-12-20',
                'hours' => 2,
                'overtime_type' => 'INVALID',
                'reason' => 'Test kategori',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('overtime_type');
    }
}
