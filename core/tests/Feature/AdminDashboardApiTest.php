<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\FormSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/**
 * 管理ダッシュボード API の権限境界（HTTP）
 *
 * Unit（LoadAdminDashboardActionTest）の契約を API 応答でも固定する
 */
class AdminDashboardApiTest extends TestCase
{
    use RefreshDatabase;
    use SetsEnabledModules;

    /** 未認証は 401 */
    public function test_unauthenticated_returns_401(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    /** 管理者には未読件数を返す（camelCase） */
    public function test_admin_receives_unread_submissions_count(): void
    {
        FormSubmission::factory()->create(['viewed_at' => null]);
        FormSubmission::factory()->create(['viewed_at' => now()]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('unreadSubmissions', 1)
            ->assertJsonStructure([
                'recentContent',
                'memberCount',
                'unreadSubmissions',
                'sessionLoginAt',
            ]);
    }

    /** Sanctum のみでは sessionLoginAt は null */
    public function test_sanctum_only_session_has_null_session_login_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('sessionLoginAt', null);
    }

    /** 管理ログイン後は sessionLoginAt が返る */
    public function test_admin_login_sets_session_login_at_on_dashboard(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $response = $this->getJson('/api/admin/dashboard')->assertOk();

        self::assertNotNull($response->json('sessionLoginAt'));
        self::assertNotSame('', $response->json('sessionLoginAt'));
    }

    /** 編集者（inbox.view なし）には未読件数を載せない */
    public function test_editor_does_not_receive_unread_submissions_count(): void
    {
        FormSubmission::factory()->create(['viewed_at' => null]);
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('unreadSubmissions', null);
    }

    /** 編集者（users.manage なし）には会員数を載せない */
    public function test_editor_does_not_receive_member_count(): void
    {
        User::factory()->create();
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('memberCount', null);
    }
}
