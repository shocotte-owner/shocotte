<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Services\AdminTwoFactorSettingsProof;
use App\Models\User;
use Tests\TestCase;

/** パスワード確認証明の時刻・本人・版の境界 */
final class AdminTwoFactorSettingsProofTest extends TestCase
{
    /** 正しい本人と版でも、ちょうど期限・期限超過・未来の時刻は拒否する */
    public function test_password_proof_enforces_time_and_binding(): void
    {
        $actor = new User;
        $actor->forceFill(['id' => 42, 'admin_auth_version' => 3]);
        $base = ['user_id' => 42, 'auth_version' => 3, 'settings_version' => 7];
        $proofs = app(AdminTwoFactorSettingsProof::class);
        foreach ([-301, -300, -299, 0, 1] as $offset) {
            $this->withSession([AdminTwoFactorSettingsProof::REAUTH_KEY => $base + ['password_confirmed_at' => now()->addSeconds($offset)->toAtomString()]]);
            self::assertSame($offset > -300 && $offset <= 0, $proofs->passwordFresh($actor, 7));
        }
        foreach ([['user_id' => 43], ['auth_version' => 4], ['settings_version' => 8]] as $changed) {
            $this->withSession([AdminTwoFactorSettingsProof::REAUTH_KEY => array_replace($base, $changed, ['password_confirmed_at' => now()->toAtomString()])]);
            self::assertFalse($proofs->passwordFresh($actor, 7));
        }
    }

    /** 欠落・壊れた時刻・配列以外の証明は拒否する */
    public function test_invalid_proofs_are_rejected(): void
    {
        $actor = new User;
        $actor->forceFill(['id' => 42, 'admin_auth_version' => 3]);
        foreach ([null, 'invalid', [], ['user_id' => 42, 'auth_version' => 3, 'settings_version' => 7, 'password_confirmed_at' => 'not-a-date']] as $payload) {
            $this->withSession([AdminTwoFactorSettingsProof::REAUTH_KEY => $payload]);
            self::assertFalse(app(AdminTwoFactorSettingsProof::class)->passwordFresh($actor, 7));
        }
    }
}
