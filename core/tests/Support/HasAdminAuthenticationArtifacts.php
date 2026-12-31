<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\OAuthGrant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** 認証失効を検証する対象本人のデータ */
trait HasAdminAuthenticationArtifacts
{
    /**
     * @param User $user 対象
     * @return array{session: string, grant: string, access: string, refresh: string}
     */
    protected function authenticationArtifacts(User $user): array
    {
        $user->forceFill(['admin_session_key' => 'old-key-'.$user->id, 'admin_session_auth_context' => 'totp'])->save();
        AdminTwoFactorCredential::query()->create(['user_id' => $user->id, 'secret' => 'JBSWY3DPEHPK3PXP', 'confirmed_at' => now()]);
        AdminTwoFactorRecoveryCode::query()->create(['user_id' => $user->id, 'code_hash' => hash('sha256', 'old-'.$user->id)]);
        AdminAuthChallenge::query()->create(['user_id' => $user->id, 'type' => AdminAuthChallengeType::SecurityEnrollment, 'session_id' => 'pending-'.$user->id, 'pending_secret' => 'JBSWY3DPEHPK3PXP', 'expires_at' => now()->addMinutes(10)]);
        $session = 'old-session-'.$user->id;
        DB::table('sessions')->insert(['id' => $session, 'user_id' => $user->id, 'payload' => base64_encode('old-session'), 'last_activity' => time()]);
        $user->createToken('old-admin-token');
        $grant = (string) Str::uuid();
        $client = (string) Str::uuid();
        $access = Str::random(80);
        $refresh = Str::random(80);
        OAuthGrant::query()->create(['id' => $grant, 'user_id' => $user->id, 'client_id' => $client, 'resource' => 'https://example.test/mcp/theme', 'revoked' => false, 'expires_at' => now()->addDay()]);
        DB::table('oauth_access_tokens')->insert(['id' => $access, 'user_id' => $user->id, 'client_id' => $client, 'grant_id' => $grant, 'revoked' => false]);
        DB::table('oauth_refresh_tokens')->insert(['id' => $refresh, 'access_token_id' => $access, 'revoked' => false]);

        return compact('session', 'grant', 'access', 'refresh');
    }

    /**
     * @param User                                                                   $user      対象
     * @param array{session: string, grant: string, access: string, refresh: string} $artifacts 旧認証データ
     */
    protected function assertAuthenticationRevoked(User $user, array $artifacts): void
    {
        $this->assertDatabaseMissing('sessions', ['id' => $artifacts['session']]);
        self::assertSame(0, $user->tokens()->count());
        $this->assertDatabaseHas('oauth_grants', ['id' => $artifacts['grant'], 'revoked' => true]);
        $this->assertDatabaseHas('oauth_access_tokens', ['id' => $artifacts['access'], 'revoked' => true]);
        $this->assertDatabaseHas('oauth_refresh_tokens', ['id' => $artifacts['refresh'], 'revoked' => true]);
        self::assertSame(0, AdminAuthChallenge::query()->where('user_id', $user->id)->whereNull('consumed_at')->where('type', AdminAuthChallengeType::SecurityEnrollment)->count());
        self::assertSame(0, AdminAuthChallenge::query()->where('user_id', $user->id)->whereNotNull('pending_secret')->count());
    }
}
