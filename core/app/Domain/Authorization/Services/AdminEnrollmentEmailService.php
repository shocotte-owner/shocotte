<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Models\AdminAuthChallenge;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use Illuminate\Support\Carbon;
use Throwable;

/**
 * 未登録 TOTP の登録メールを、利用者の登録アドレスへ送る
 *
 * 平文コードは保存もレスポンスも履歴も残さない。
 */
final readonly class AdminEnrollmentEmailService
{
    /**
     * @param AdminAuthCodeMac        $codeMac          メールコードの HMAC
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     */
    public function __construct(
        private AdminAuthCodeMac $codeMac,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * パスワード確認で作った要求へ、最初の確認コードを送る
     *
     * @param AdminAuthChallenge $challenge 登録メール要求
     * @param User               $user      対象
     */
    public function deliverInitial(AdminAuthChallenge $challenge, User $user): void
    {
        $this->transmit($challenge, $user, false);
    }

    /**
     * 直前のコードを無効にして送り直す。送れないときは結果区分を返す
     *
     * @param  AdminAuthChallenge $challenge 登録メール要求
     * @param  User               $user      対象
     */
    public function replaceCode(AdminAuthChallenge $challenge, User $user): ?AdminLoginOutcome
    {
        if ($challenge->send_count >= (int) config('shocotte.admin_two_factor.email.max_sends')) {
            return AdminLoginOutcome::TooManyAttempts;
        }

        $sentAt = $challenge->last_sent_at;
        $interval = (int) config('shocotte.admin_two_factor.email.resend_interval_seconds');
        if ($sentAt instanceof Carbon && $sentAt->greaterThan(now()->subSeconds($interval))) {
            return AdminLoginOutcome::ResendTooSoon;
        }

        $this->transmit($challenge, $user, true);

        return null;
    }

    /**
     * 保存した宛先と今の登録メールが一致するか。未送信なら一致とみなす
     *
     * @param AdminAuthChallenge $challenge 要求
     * @param User               $user      対象
     */
    public function destinationMatches(AdminAuthChallenge $challenge, User $user): bool
    {
        $stored = $challenge->destination_hash;
        if (! is_string($stored) || $stored === '') {
            return true;
        }

        return hash_equals($stored, hash('sha256', mb_strtolower(trim($user->email))));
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
            $user->notify(new AdminEnrollmentEmailNotification($locale, $plain, max(1, intdiv($ttl + 59, 60))));
            $sent = true;
        } catch (Throwable $exception) {
            report($exception);
            $this->activityLogWrite->log(
                'admin.two_factor.notification_failed',
                $user,
                ['notice' => 'enrollment_email'],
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
}
