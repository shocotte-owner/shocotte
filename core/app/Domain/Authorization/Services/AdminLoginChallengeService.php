<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;
use Illuminate\Support\Carbon;

/**
 * 管理ログインの未完了要求を発行・参照・破棄する
 *
 * 平文パスワードと認証コードは保存しない。
 */
final class AdminLoginChallengeService
{
    /**
     * @param AdminTwoFactorRequirement   $requirement     二段階認証の要否
     * @param AdminEnrollmentEmailService $enrollmentEmail 登録メール本人確認
     * @param AdminTotpEnrollmentService  $totpEnrollment  TOTP 登録の次操作
     * @param AdminLoginEmailService      $loginEmail      メール方式の確認コード
     * @param AdminLoginEmailGuard        $loginEmailGuard メール方式の保存確認
     */
    public function __construct(
        private readonly AdminTwoFactorRequirement $requirement,
        private readonly AdminEnrollmentEmailService $enrollmentEmail,
        private readonly AdminTotpEnrollmentService $totpEnrollment,
        private readonly AdminLoginEmailService $loginEmail,
        private readonly AdminLoginEmailGuard $loginEmailGuard,
    ) {}

    /**
     * 同じブラウザーの未完了要求を消し、新しい要求を作る
     *
     * @param  User        $user              パスワードを確認した管理ユーザー
     * @param  string|null $previousSessionId 再生成前のセッション ID
     */
    public function open(User $user, ?string $previousSessionId): AdminLoginChallengeState
    {
        $pending = AdminAuthChallenge::query()
            ->where('user_id', $user->id)
            ->whereNull('consumed_at')
            ->whereIn('type', $this->loginStageTypes());
        if ($previousSessionId === null || $previousSessionId === '') {
            $pending->whereNull('session_id');
        } else {
            $pending->where('session_id', $previousSessionId);
        }
        $pending->delete();

        $method = $this->requirement->method();
        $confirmedAt = AdminTwoFactorCredential::query()
            ->where('user_id', $user->id)
            ->value('confirmed_at');
        $type = $method === AdminTwoFactorMethod::Totp && $confirmedAt === null
            ? AdminAuthChallengeType::EnrollmentEmail
            : AdminAuthChallengeType::Login;
        $expiresAt = now()->addSeconds((int) config('shocotte.admin_two_factor.email.challenge_ttl_seconds'));
        $passwordHash = $user->getAuthPassword();

        $challenge = AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => $type,
            'session_id' => null,
            'admin_auth_version' => (int) $user->admin_auth_version,
            'settings_version' => $this->requirement->settingsVersion(),
            'credentials_fingerprint' => hash('sha256', is_string($passwordHash) ? $passwordHash : ''),
            'expires_at' => $expiresAt,
            'failed_attempts' => 0,
            'send_count' => 0,
        ]);
        $mail = match (true) {
            $type === AdminAuthChallengeType::EnrollmentEmail => $this->enrollmentEmail,
            $method === AdminTwoFactorMethod::Email => $this->loginEmail,
            default => null,
        };
        if ($mail !== null) {
            $mail->deliverInitial($challenge, $user);
            $challenge->refresh();
            $user->refresh();
        }

        return $this->state($challenge, $method, $type, $user->email, $expiresAt);
    }

    /**
     * 再生成後のセッション ID を要求へ結び付ける
     *
     * @param  integer $challengeId 要求 ID
     * @param  string  $sessionId   再生成後のセッション ID
     */
    public function bindSession(int $challengeId, string $sessionId): void
    {
        AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->whereNull('consumed_at')
            ->update(['session_id' => $sessionId]);
    }

    /**
     * このブラウザーの未完了要求。無ければ null
     *
     * @param  integer $challengeId セッション上の要求 ID
     * @param  string  $sessionId   現在のセッション ID
     */
    public function findOpen(int $challengeId, string $sessionId): ?AdminLoginChallengeState
    {
        $challenge = $this->openRow($challengeId, $sessionId);
        if ($challenge === null) {
            return null;
        }

        $user = $challenge->user;
        if ($user === null) {
            return null;
        }

        return $this->state(
            $challenge,
            $this->requirement->method(),
            $challenge->type,
            $user->email,
            $challenge->expires_at ?? now(),
        );
    }

    /**
     * 未完了要求を破棄する。対象が無ければ false
     *
     * @param  integer $challengeId セッション上の要求 ID
     * @param  string  $sessionId   現在のセッション ID
     */
    public function cancel(int $challengeId, string $sessionId): bool
    {
        $challenge = $this->openRow($challengeId, $sessionId);
        if ($challenge === null) {
            return false;
        }

        $challenge->delete();

        return true;
    }

    /**
     * 会員ログインが成立したセッションの管理ログイン要求を消す
     *
     * セッション ID が変わっていても、そのセッションが持っている要求は破棄する
     *
     * @param  string       $sessionId   会員ログイン時のセッション ID
     * @param  integer|null $challengeId セッションが保持している要求 ID
     */
    public function discardForSession(string $sessionId, ?int $challengeId = null): void
    {
        if ($challengeId === null && $sessionId === '') {
            return;
        }

        $query = AdminAuthChallenge::query()
            ->whereNull('consumed_at')
            ->whereIn('type', $this->loginStageTypes());
        match ($challengeId) {
            null => $query->where('session_id', $sessionId),
            default => $query->whereKey($challengeId),
        };

        $query->delete();
    }

    /**
     * @param  integer $challengeId 要求 ID
     * @param  string  $sessionId   セッション ID
     */
    private function openRow(int $challengeId, string $sessionId): ?AdminAuthChallenge
    {
        if ($sessionId === '') {
            return null;
        }

        $row = AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->where('session_id', $sessionId)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->whereIn('type', $this->loginStageTypes())
            ->first();
        if ($row === null) {
            return null;
        }

        $owner = $row->user;
        if ($owner instanceof User && ! $this->enrollmentEmail->destinationMatches($row, $owner)) {
            $row->forceFill(['consumed_at' => now()])->save();

            return null;
        }

        return $row;
    }

    /**
     * @return list<string>
     */
    private function loginStageTypes(): array
    {
        return [
            AdminAuthChallengeType::Login->value,
            AdminAuthChallengeType::EnrollmentEmail->value,
            AdminAuthChallengeType::TotpEnrollment->value,
        ];
    }

    /**
     * @param  AdminAuthChallenge     $challenge 保存した要求
     * @param  AdminTwoFactorMethod   $method    サイトの認証方式
     * @param  AdminAuthChallengeType $type      要求種別
     * @param  string                 $email     本人のメールアドレス
     * @param  Carbon                 $expiresAt 期限
     */
    private function state(
        AdminAuthChallenge $challenge,
        AdminTwoFactorMethod $method,
        AdminAuthChallengeType $type,
        string $email,
        Carbon $expiresAt,
    ): AdminLoginChallengeState {
        $needsDestination = $type === AdminAuthChallengeType::EnrollmentEmail
            || $method === AdminTwoFactorMethod::Email;
        $masked = null;
        if ($needsDestination) {
            $at = strpos($email, '@');
            $masked = $at === false
                ? '***'
                : mb_substr($email, 0, 1).'***'.substr($email, $at);
        }
        $resendAt = null;
        if ($type === AdminAuthChallengeType::EnrollmentEmail && $challenge->last_sent_at instanceof Carbon) {
            $resendAt = $challenge->last_sent_at->copy()->addSeconds(
                (int) config('shocotte.admin_two_factor.email.resend_interval_seconds'),
            );
        }
        [$next, $status] = match (true) {
            $type === AdminAuthChallengeType::EnrollmentEmail => [
                AdminLoginChallengeState::NEXT_VERIFY_EMAIL,
                AdminLoginChallengeState::STATUS_ENROLLMENT,
            ],
            $type === AdminAuthChallengeType::TotpEnrollment => [
                $this->totpEnrollment->nextStep($challenge),
                AdminLoginChallengeState::STATUS_ENROLLMENT,
            ],
            $this->loginEmailGuard->awaitingAcknowledge($challenge) => [
                AdminLoginChallengeState::NEXT_ACKNOWLEDGE_ENROLLMENT,
                AdminLoginChallengeState::STATUS_ENROLLMENT,
            ],
            default => [
                AdminLoginChallengeState::NEXT_VERIFY_CODE,
                AdminLoginChallengeState::STATUS_CHALLENGE,
            ],
        };

        return new AdminLoginChallengeState(
            id: $challenge->id,
            status: $status,
            method: $method->value,
            expiresAt: $expiresAt,
            resendAvailableAt: $resendAt,
            maskedDestination: $masked,
            next: $next,
        );
    }
}
