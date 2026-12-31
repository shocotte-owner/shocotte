<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Services\AdminRecoveryCodeGenerator;
use App\Domain\Authorization\Services\AdminSecurityProof;
use App\Http\Resources\AdminSecurityResource;
use App\Models\AdminAuthChallenge;
use Tests\TestCase;

/** 本人用証明の期限・用途と秘密情報の公開境界 */
final class AdminSecurityProofTest extends TestCase
{
    /** 境界時刻・別用途・消費済みを証明として受け付けない */
    public function test_proof_time_type_and_consumption_boundaries(): void
    {
        $this->travelTo(now()->startOfSecond());
        $proof = new AdminSecurityProof;
        self::assertFalse($proof->confirmed(null));
        foreach ([-301, -300, -299, 0, 1] as $offset) {
            $challenge = new AdminAuthChallenge(['type' => AdminAuthChallengeType::SecurityReauth, 'verified_at' => now()->addSeconds($offset), 'expires_at' => now()->addMinutes(5)]);
            self::assertSame($offset > -300 && $offset <= 0, $proof->confirmed($challenge));
        }
        foreach ([['type' => AdminAuthChallengeType::SettingsReauth], ['consumed_at' => now()], ['verified_at' => null], ['expires_at' => now()], ['expires_at' => null]] as $invalid) {
            $challenge = new AdminAuthChallenge(['type' => AdminAuthChallengeType::SecurityReauth, 'verified_at' => now(), 'expires_at' => now()->addMinutes(5)]);
            $challenge->forceFill($invalid);
            self::assertFalse($proof->confirmed($challenge));
        }
    }

    /** 一回生成するコードの数・長さ・文字種と独立性 */
    public function test_codes_have_at_least_128_bits_and_are_generated_independently(): void
    {
        config(['shocotte.admin_two_factor.recovery_code_count' => 10]);
        $generator = new AdminRecoveryCodeGenerator;
        $first = $generator->generate();
        self::assertCount(10, array_unique($first));
        foreach ($first as $code) {
            self::assertMatchesRegularExpression('/^[0-9a-f]{32}$/D', $code);
        }
        self::assertSame([], array_intersect($first, $generator->generate()));
    }

    /** Resource は内部の通知指示やハッシュを公開しない */
    public function test_resource_omits_internal_and_unknown_fields(): void
    {
        self::assertSame(['status' => 'completed'], AdminSecurityResource::make(['status' => 'completed', 'notice' => 'enrolled', 'pending_secret' => 'secret', 'codeHash' => 'hash', 'userId' => 999])->resolve());
    }
}
