<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminAuthenticationInvalidator;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\HasAdminAuthenticationArtifacts;
use Tests\TestCase;

/** 全認証の失効と登録済みの追加認証の保存範囲 */
final class AdminAuthenticationInvalidatorTest extends TestCase
{
    use HasAdminAuthenticationArtifacts;
    use RefreshDatabase;

    /** 資格変更では世代を進め、他者や登録済みの認証手段は変更しない */
    public function test_invalidates_all_sessions_and_tokens_without_erasing_registered_factors(): void
    {
        $target = User::factory()->editor()->create(['login_disabled' => true]);
        $other = User::factory()->editor()->create();
        $artifacts = $this->authenticationArtifacts($target);
        $otherArtifacts = $this->authenticationArtifacts($other);
        $before = $target->fresh()->admin_auth_version;
        $updated = app(AdminAuthenticationInvalidator::class)->invalidate($target);

        self::assertSame($before + 1, $updated->admin_auth_version);
        self::assertTrue($updated->isLoginDisabled());
        self::assertNull($updated->remember_token);
        self::assertNotSame('old-key-'.$target->id, $updated->admin_session_key);
        $this->assertAuthenticationRevoked($target, $artifacts);
        self::assertSame(1, AdminTwoFactorCredential::query()->where('user_id', $target->id)->count());
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->where('user_id', $target->id)->count());
        $this->assertDatabaseHas('oauth_grants', ['id' => $otherArtifacts['grant'], 'revoked' => false]);
        $this->assertDatabaseHas('sessions', ['id' => $otherArtifacts['session']]);
    }

    /** 他者リセット・削除では登録済み鍵と本人用コードも消去する */
    public function test_can_erase_registered_factors(): void
    {
        $target = User::factory()->editor()->create();
        $artifacts = $this->authenticationArtifacts($target);
        app(AdminAuthenticationInvalidator::class)->invalidate($target, true);
        $this->assertAuthenticationRevoked($target, $artifacts);
        self::assertSame(0, AdminTwoFactorCredential::query()->count());
        self::assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
    }
}
