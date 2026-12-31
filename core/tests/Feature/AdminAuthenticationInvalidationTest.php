<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AdminAuthChallenge;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\HasAdminAuthenticationArtifacts;
use Tests\TestCase;

/** 既存の管理ユーザー更新・削除に認証失効を適用する */
final class AdminAuthenticationInvalidationTest extends TestCase
{
    use HasAdminAuthenticationArtifacts;
    use RefreshDatabase;

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function changes(): iterable
    {
        yield 'パスワード' => [['password' => 'New-password-123', 'passwordConfirmation' => 'New-password-123']];
        yield 'メール' => [['email' => 'updated@example.test']];
        yield '停止' => [['loginDisabled' => true]];
        yield '停止解除' => [['loginDisabled' => false]];
    }

    /**
     * @param array<string, mixed> $changed 資格変更
     */
    #[DataProvider('changes')]
    public function test_credential_changes_invalidate_all_authentication(array $changed): void
    {
        $target = User::factory()->editor()->create(['login_disabled' => ($changed['loginDisabled'] ?? null) === false]);
        $artifacts = $this->authenticationArtifacts($target);
        $version = $target->fresh()->admin_auth_version;
        Sanctum::actingAs(User::factory()->superuser()->create());
        $this->patchJson('/api/admin/users/'.$target->id, $changed + ['email' => $target->email, 'roleId' => $target->role_id])->assertOk();
        $this->assertAuthenticationRevoked($target, $artifacts);
        self::assertSame($version + 1, $target->fresh()->admin_auth_version);
    }

    /** 通常の名前変更と同じ値の保存では既存認証を失効させない */
    public function test_ordinary_and_unchanged_fields_keep_authentication(): void
    {
        $target = User::factory()->editor()->create();
        $artifacts = $this->authenticationArtifacts($target);
        Sanctum::actingAs(User::factory()->superuser()->create());
        $this->patchJson('/api/admin/users/'.$target->id, ['roleId' => $target->role_id, 'name' => 'Renamed', 'email' => $target->email, 'loginDisabled' => false])->assertOk();
        $this->assertDatabaseHas('sessions', ['id' => $artifacts['session']]);
        $this->assertDatabaseHas('oauth_grants', ['id' => $artifacts['grant'], 'revoked' => false]);
        self::assertSame(1, $target->tokens()->count());
    }

    /** 削除では鍵・コード・旧復旧コード・トークンも利用できなくする */
    public function test_deletion_revokes_authentication_and_erases_factors(): void
    {
        $target = User::factory()->editor()->create();
        $artifacts = $this->authenticationArtifacts($target);
        Sanctum::actingAs(User::factory()->superuser()->create());
        $this->deleteJson('/api/admin/users/'.$target->id)->assertNoContent();
        $this->assertAuthenticationRevoked($target, $artifacts);
        $this->assertDatabaseMissing('admin_two_factor_credentials', ['user_id' => $target->id]);
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['user_id' => $target->id]);
        self::assertSame(0, AdminAuthChallenge::query()->where('user_id', $target->id)->whereNull('consumed_at')->count());
        $this->assertSoftDeleted('users', ['id' => $target->id]);
    }
}
