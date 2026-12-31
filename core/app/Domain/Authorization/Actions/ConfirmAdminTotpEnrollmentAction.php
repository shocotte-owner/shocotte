<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Services\AdminTotpEnrollmentConfirmService;

/** 準備中の TOTP を確認し、リカバリーコードを一度だけ返す */
final readonly class ConfirmAdminTotpEnrollmentAction
{
    /**
     * @param AdminTotpEnrollmentConfirmService $confirm コード確認
     */
    public function __construct(
        private AdminTotpEnrollmentConfirmService $confirm,
    ) {}

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string       $code        入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp    クライアント IP
     */
    public function execute(?int $challengeId, string $sessionId, string $code, ?string $clientIp): AdminLoginResult
    {
        return $this->confirm->confirm($challengeId, $sessionId, $code, $clientIp);
    }
}
