<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Services\AdminLoginEmailDispatch;

/** 未登録 TOTP の登録メール確認コードを再送する */
final readonly class ResendAdminEnrollmentEmailAction
{
    /**
     * @param AdminLoginEmailDispatch $dispatch メール確認の振り分け
     */
    public function __construct(
        private AdminLoginEmailDispatch $dispatch,
    ) {}

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function execute(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        return $this->dispatch->resend($challengeId, $sessionId, $clientIp);
    }
}
