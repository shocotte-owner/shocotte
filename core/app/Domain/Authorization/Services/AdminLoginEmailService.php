<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginEnrollmentMaterial;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\User;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Support\Carbon;
use Throwable;

/**
 * メール方式の確認コードを、登録アドレスへ送る
 *
 * 平文コードは保存もレスポンスも履歴も残さない。
 */
final readonly class AdminLoginEmailService
{
    /**
     * @param AdminAuthCodeMac        $codeMac          メールコードの HMAC
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     * @param AdminLoginEmailGuard    $guard            要求の資格
     */
    public function __construct(
        private AdminAuthCodeMac $codeMac,
        private ActivityLogWriteService $activityLogWrite,
        private AdminLoginEmailGuard $guard,
    ) {}

    /**
     * パスワード確認で作った要求へ、最初の確認コードを送る
     *
     * @param AdminAuthChallenge $challenge ログイン要求
     * @param User               $user      対象
     */
    public function deliverInitial(AdminAuthChallenge $challenge, User $user): void
    {
        $this->transmit($challenge, $user, false);
    }

    /**
     * 同じ要求の確認コードを送り直す
     *
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function resend(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        if (! $this->guard->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        $challenge = $this->guard->openRow($challengeId, $sessionId, false);
        if (! $challenge instanceof AdminAuthChallenge) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        if ($this->resendClosed($challenge)) {
            return new AdminLoginResult(AdminLoginOutcome::ResendUnavailable);
        }
        $user = User::query()->whereKey($challenge->user_id)->first();
        if (! $user instanceof User || ! $this->guard->stillEligible($user, $challenge)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        if ($challenge->send_count >= (int) config('shocotte.admin_two_factor.email.max_sends')) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        if ($this->tooSoon($challenge)) {
            return new AdminLoginResult(AdminLoginOutcome::ResendTooSoon);
        }
        $this->transmit($challenge, $user, true);

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::AdditionalAuthRequired,
            challenge: $this->stateFor($challenge->refresh(), $user, null),
        );
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function resendClosed(AdminAuthChallenge $challenge): bool
    {
        return $challenge->type !== AdminAuthChallengeType::Login
            || $this->guard->awaitingAcknowledge($challenge);
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function tooSoon(AdminAuthChallenge $challenge): bool
    {
        $sentAt = $challenge->last_sent_at;
        $interval = (int) config('shocotte.admin_two_factor.email.resend_interval_seconds');

        return $sentAt instanceof Carbon && $sentAt->greaterThan(now()->subSeconds($interval));
    }

    /**
     * @param AdminAuthChallenge $challenge 要求
     * @param User               $user      対象
     * @param boolean            $replace   再送で直前のコードを無効にするか
     */
    private function transmit(AdminAuthChallenge $challenge, User $user, bool $replace): void
    {
        if ($replace) {
            $challenge->forceFill(['code_hmac' => null, 'hmac_key_id' => null])->save();
        }
        $plain = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $ttl = (int) config('shocotte.admin_two_factor.email.code_ttl_seconds');
        $locale = is_string($user->admin_locale) && $user->admin_locale !== ''
            ? $user->admin_locale
            : (string) config('app.locale');
        $sent = false;
        try {
            $user->notify(new AdminLoginEmailCodeNotification($locale, $plain, max(1, intdiv($ttl + 59, 60))));
            $sent = true;
        } catch (Throwable $exception) {
            report($exception);
            $this->activityLogWrite->log(
                'admin.two_factor.notification_failed',
                $user,
                ['notice' => 'login_email'],
                actorId: $user->id,
            );
        }
        $challenge->forceFill([
            'destination_hash' => hash('sha256', mb_strtolower(trim($user->email))),
            'last_sent_at' => now(),
            'code_hmac' => $sent ? $this->codeMac->sign((string) $challenge->id, $plain) : null,
            'hmac_key_id' => $sent ? $this->codeMac->keyId() : null,
            'send_count' => $sent ? $challenge->send_count + 1 : $challenge->send_count,
        ])->save();
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  list<string>|null  $codes     初回だけ返すリカバリーコード
     */
    public function stateFor(AdminAuthChallenge $challenge, User $user, ?array $codes): AdminLoginChallengeState
    {
        $at = strpos($user->email, '@');
        $masked = $at === false ? '***' : mb_substr($user->email, 0, 1).'***'.substr($user->email, $at);
        $awaiting = $codes !== null;

        return new AdminLoginChallengeState(
            id: $challenge->id,
            status: $awaiting
                ? AdminLoginChallengeState::STATUS_ENROLLMENT
                : AdminLoginChallengeState::STATUS_CHALLENGE,
            method: AdminTwoFactorMethod::Email->value,
            expiresAt: $challenge->expires_at ?? now(),
            resendAvailableAt: $challenge->last_sent_at instanceof Carbon
                ? $challenge->last_sent_at->copy()->addSeconds(
                    (int) config('shocotte.admin_two_factor.email.resend_interval_seconds'),
                )
                : null,
            maskedDestination: $masked,
            next: $awaiting
                ? AdminLoginChallengeState::NEXT_ACKNOWLEDGE_ENROLLMENT
                : AdminLoginChallengeState::NEXT_VERIFY_CODE,
            material: $codes === null ? null : new AdminLoginEnrollmentMaterial(recoveryCodes: $codes),
        );
    }
}
