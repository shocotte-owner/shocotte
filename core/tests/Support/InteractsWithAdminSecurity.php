<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Support\Facades\Notification;

/** 本人用セキュリティ API の認証済み fixture */
trait InteractsWithAdminSecurity
{
    /**
     * @param string  $method    サイトの方式
     * @param boolean $superuser スーパーユーザか
     */
    protected function actor(string $method, bool $superuser = false): User
    {
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_enabled'], ['value' => '1']);
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_method'], ['value' => $method]);
        $condition = $superuser && config('shocotte.admin_two_factor.superuser_disabled') ? AdminSessionAuthCondition::SuperuserEnvironment : AdminSessionAuthCondition::from($method);
        $actor = User::factory()->editor()->create(['is_superuser' => $superuser, 'admin_session_key' => 'security-test-key', 'admin_session_auth_context' => $condition->value]);
        $actor->refresh();
        AdminTwoFactorCredential::query()->create(['user_id' => $actor->id, 'secret' => app(AdminTotp::class)->generateSecret(), 'confirmed_at' => now()]);
        AdminTwoFactorRecoveryCode::query()->create(['user_id' => $actor->id, 'code_hash' => hash('sha256', 'old-recovery')]);
        $proof = new AdminSessionAuthProof($actor->id, $actor->admin_auth_version, 0, $condition, now());
        $this->actingAs($actor)->withSession(['admin.session_key' => 'security-test-key', AdminSessionAuthProof::SESSION_KEY => $proof->toSession()]);

        return $actor;
    }

    /**
     * @param User $actor 本人
     */
    protected function reauthenticate(User $actor): void
    {
        $result = $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk()->assertJsonPath('status', 'codeRequired');
        $code = $result->json('method') === 'email' ? $this->emailCode($actor) : app(AdminTotp::class)->currentCode(AdminTwoFactorCredential::query()->where('user_id', $actor->id)->firstOrFail()->secret, now()->getTimestamp());
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password', 'code' => $code])->assertOk()->assertJsonPath('status', 'reauthenticated');
    }

    /**
     * @param User $actor 本人
     */
    protected function emailCode(User $actor): string
    {
        $notifications = Notification::sent($actor, AdminLoginEmailCodeNotification::class);
        $notification = $notifications->last();
        self::assertInstanceOf(AdminLoginEmailCodeNotification::class, $notification);

        return $notification->code;
    }

    /**
     * 許容時間内のどの TOTP にも一致しないテスト用コード
     *
     * @param string $secret 検証対象の秘密鍵
     */
    protected function wrongTotpCode(string $secret): string
    {
        $totp = app(AdminTotp::class);
        for ($number = 0; $number < 1000000; $number++) {
            $code = str_pad((string) $number, 6, '0', STR_PAD_LEFT);
            if ($totp->matchingStep($secret, $code, now()->getTimestamp(), null) === null) {
                return $code;
            }
        }
        throw new \LogicException('No invalid TOTP test code found');
    }
}
