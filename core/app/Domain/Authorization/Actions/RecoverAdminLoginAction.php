<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Services\AdminLoginRecoveryService;
use App\Domain\Authorization\Services\AdminSecurityNotifier;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** 復旧コードの検証と消費後の本人通知 */
final readonly class RecoverAdminLoginAction
{
    /**
     * @param AdminLoginRecoveryService $recovery 復旧コードの消費
     * @param AdminSecurityNotifier     $notifier 本人通知
     */
    public function __construct(private AdminLoginRecoveryService $recovery, private AdminSecurityNotifier $notifier) {}

    /**
     * @param integer|null $challengeId 要求 ID
     * @param string       $sessionId   ブラウザー
     * @param string       $code        復旧コード
     * @param string|null  $clientIp    接続元
     */
    public function execute(?int $challengeId, string $sessionId, string $code, ?string $clientIp): AdminLoginResult
    {
        $result = DB::transaction(fn (): AdminLoginResult => $this->recovery->recover($challengeId, $sessionId, $code, $clientIp), 3);
        if ($result->user instanceof User) {
            $this->notifier->send($result->user, 'restored', $clientIp);
        }

        return $result;
    }
}
