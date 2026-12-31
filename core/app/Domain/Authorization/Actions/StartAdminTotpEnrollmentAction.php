<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Services\AdminTotpEnrollmentService;

/** メール確認後の TOTP 登録準備を始める */
final readonly class StartAdminTotpEnrollmentAction
{
    /**
     * @param AdminTotpEnrollmentService $enrollment 登録準備
     */
    public function __construct(
        private AdminTotpEnrollmentService $enrollment,
    ) {}

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function execute(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        return $this->enrollment->start($challengeId, $sessionId, $clientIp);
    }
}
