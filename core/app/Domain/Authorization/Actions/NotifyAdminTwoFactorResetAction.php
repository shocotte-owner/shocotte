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

/** 復旧コードを変更・再表示せず、リセット通知だけを再送する */
final readonly class NotifyAdminTwoFactorResetAction
{
    /**
     * @param AdminSecurityService       $security 操作者
     * @param AdminTwoFactorResetService $reset    対象と履歴
     * @param AdminTwoFactorResetPolicy  $policy   認可
     * @param AdminSecurityLimiter       $limiter  試行制限
     * @param AdminSecurityNotifier      $notifier 通知
     */
    public function __construct(private AdminSecurityService $security, private AdminTwoFactorResetService $reset, private AdminTwoFactorResetPolicy $policy, private AdminSecurityLimiter $limiter, private AdminSecurityNotifier $notifier) {}

    /**
     * @param integer     $actorId  操作者 ID
     * @param integer     $targetId 対象 ID
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function execute(int $actorId, int $targetId, ?string $clientIp): array
    {
        $target = DB::transaction(function () use ($actorId, $targetId, $clientIp): User|string {
            $actor = $this->security->actor($actorId);
            $target = $this->reset->target($targetId);
            $this->policy->assertAllowed($actor, $target);
            if (! $this->limiter->allow($actor, $clientIp, false)) {
                return 'tooManyAttempts';
            }

            return $this->reset->recordNotification($target, $actor, $clientIp) ? $target : 'ineligible';
        });
        if (! $target instanceof User) {
            return ['status' => $target];
        }
        $this->notifier->send($target, 'reset', $clientIp);

        return ['status' => 'notified'];
    }
}
