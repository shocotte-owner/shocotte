<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Policies\AdminTwoFactorResetPolicy;
use App\Domain\Authorization\Services\AdminSecurityLimiter;
use App\Domain\Authorization\Services\AdminSecurityNotifier;
use App\Domain\Authorization\Services\AdminSecurityService;
use App\Domain\Authorization\Services\AdminTwoFactorResetService;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** 再認証したスーパーユーザによる他者リセット */
final readonly class ResetAdminTwoFactorAction
{
    /**
     * @param AdminSecurityService       $security 操作者と再認証
     * @param AdminTwoFactorResetService $reset    リセット
     * @param AdminTwoFactorResetPolicy  $policy   操作者と対象の認可
     * @param AdminSecurityLimiter       $limiter  試行制限
     * @param AdminSecurityNotifier      $notifier 本人通知
     */
    public function __construct(private AdminSecurityService $security, private AdminTwoFactorResetService $reset, private AdminTwoFactorResetPolicy $policy, private AdminSecurityLimiter $limiter, private AdminSecurityNotifier $notifier) {}

    /**
     * @param integer     $actorId  操作者 ID
     * @param integer     $targetId 対象 ID
     * @param string      $reason   理由
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function execute(int $actorId, int $targetId, string $reason, ?string $clientIp): array
    {
        $recipient = null;
        $result = DB::transaction(function () use ($actorId, $targetId, $reason, $clientIp, &$recipient): array {
            $actor = $this->security->actor($actorId);
            $target = $this->reset->target($targetId);
            $this->policy->assertAllowed($actor, $target);
            if (! $this->limiter->allow($actor, $clientIp, false)) {
                return ['status' => 'tooManyAttempts'];
            }
            $proof = $this->security->proof($actor);
            if ($proof === null) {
                return ['status' => 'reauthRequired'];
            }
            $recipient = $target;

            return $this->reset->reset($target, $actor, $proof, $reason, $clientIp);
        }, 3);
        if ($recipient instanceof User) {
            $this->notifier->send($recipient, 'reset', $clientIp);
        }

        return $result;
    }
}
