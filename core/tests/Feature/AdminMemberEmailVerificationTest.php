<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理会員メールアドレス手動認証 API
 */
final class AdminMemberEmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    /** admin は未認証会員を認証済みにできる */
    public function test_admin_can_verify_member_email(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);
        Sanctum::actingAs($admin);

        $response = $this->patchJson(
            "/api/admin/users/{$member->id}/email-verification",
        )
            ->assertOk()
            ->assertJsonPath('id', $member->id)
            ->assertJsonPath('email', $member->email)
            ->assertJsonMissingPath('email_verified_at');

        self::assertIsString($response->json('emailVerifiedAt'));
        self::assertNotNull($member->fresh()?->email_verified_at);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'member.email.manually_verified',
            'subject_id' => $member->id,
        ]);
    }

    /** 再実行しても操作履歴は増えない */
    public function test_repeated_verification_is_idempotent(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);
        Sanctum::actingAs($admin);

        $path = "/api/admin/users/{$member->id}/email-verification";
        $this->patchJson($path)->assertOk();
        $this->patchJson($path)->assertOk();

        self::assertSame(1, ActivityLog::query()
            ->where('action', 'member.email.manually_verified')
            ->where('subject_id', $member->id)
            ->count());
    }

    /** editor は users.manage がなく 403 */
    public function test_editor_is_forbidden(): void
    {
        $editor = User::factory()->editor()->create();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);
        Sanctum::actingAs($editor);

        $this->patchJson("/api/admin/users/{$member->id}/email-verification")
            ->assertForbidden();
    }

    /** 未認証管理セッションは 401 */
    public function test_guest_is_unauthorized(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $this->patchJson("/api/admin/users/{$member->id}/email-verification")
            ->assertUnauthorized();
    }

    /** 管理ユーザーは対象外で 404 */
    public function test_backend_user_target_returns_not_found(): void
    {
        $admin = User::factory()->admin()->create();
        $editor = User::factory()->editor()->create(['email_verified_at' => null]);
        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/users/{$editor->id}/email-verification")
            ->assertNotFound();
    }

    /** 退会済み会員は route model binding で 404 */
    public function test_withdrawn_member_target_returns_not_found(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);
        $member->delete();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/users/{$member->id}/email-verification")
            ->assertNotFound();
    }
}
