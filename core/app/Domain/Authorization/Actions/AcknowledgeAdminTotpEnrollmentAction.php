<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminLoginEmailVerifier;
use App\Domain\Authorization\Services\AdminTotpEnrollmentAcknowledgeService;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;

/** リカバリーコードの保存確認後に TOTP 登録とログインを完成する */
final readonly class AcknowledgeAdminTotpEnrollmentAction
{
    /**
     * @param AdminTotpEnrollmentAcknowledgeService $acknowledge TOTP の保存確認
     * @param AdminLoginEmailVerifier               $loginEmail  メール方式の保存確認
     * @param AdminTwoFactorRequirement             $requirement 二段階認証の要否
     */
    public function __construct(
        private AdminTotpEnrollmentAcknowledgeService $acknowledge,
        private AdminLoginEmailVerifier $loginEmail,
        private AdminTwoFactorRequirement $requirement,
    ) {}

    /**
     * @param  integer|null $challengeId   セッション上の要求 ID
     * @param  string       $sessionId     現在のセッション ID
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    public function execute(
        ?int $challengeId,
        string $sessionId,
        ?string $clientIp,
        ?string $visitorLocale = null,
    ): AdminLoginResult {
        if ($this->requirement->method() === AdminTwoFactorMethod::Email) {
            return $this->loginEmail->acknowledge($challengeId, $sessionId, $clientIp, $visitorLocale);
        }

        return $this->acknowledge->acknowledge($challengeId, $sessionId, $clientIp, $visitorLocale);
    }
}
