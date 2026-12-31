<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;

/**
 * 登録メール本人確認と、メール方式ログインの入口を分ける
 */
final readonly class AdminLoginEmailDispatch
{
    /**
     * @param AdminEnrollmentEmailVerifier $enrollment  登録メール本人確認
     * @param AdminLoginEmailVerifier      $loginEmail  メール方式の検証
     * @param AdminLoginEmailService       $loginMail   メール方式の送信
     * @param AdminTwoFactorRequirement    $requirement 二段階認証の要否
     */
    public function __construct(
        private AdminEnrollmentEmailVerifier $enrollment,
        private AdminLoginEmailVerifier $loginEmail,
        private AdminLoginEmailService $loginMail,
        private AdminTwoFactorRequirement $requirement,
    ) {}

    /**
     * メール確認が担当するときだけ結果を返す
     *
     * @param  integer|null $challengeId   セッション上の要求 ID
     * @param  string       $sessionId     現在のセッション ID
     * @param  string       $code          入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    public function verify(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
        ?string $visitorLocale = null,
    ): ?AdminLoginResult {
        $type = $challengeId === null
            ? null
            : AdminAuthChallenge::query()->whereKey($challengeId)->value('type');
        if ($type === AdminAuthChallengeType::EnrollmentEmail) {
            return $this->enrollment->verify($challengeId, $sessionId, $code, $clientIp);
        }
        if ($this->requirement->method() === AdminTwoFactorMethod::Email) {
            return $this->loginEmail->verify($challengeId, $sessionId, $code, $clientIp, $visitorLocale);
        }

        return null;
    }

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function resend(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        if ($this->requirement->method() === AdminTwoFactorMethod::Email) {
            return $this->loginMail->resend($challengeId, $sessionId, $clientIp);
        }

        return $this->enrollment->resend($challengeId, $sessionId, $clientIp);
    }
}
