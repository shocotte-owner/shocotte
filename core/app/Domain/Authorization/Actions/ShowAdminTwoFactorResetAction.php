<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Policies\AdminTwoFactorResetPolicy;
use App\Domain\Authorization\Services\AdminSecurityService;
use App\Domain\Authorization\Services\AdminTwoFactorResetService;
use Illuminate\Support\Facades\DB;

/** 編集画面へ他者リセットの可否と状態を返す */
final readonly class ShowAdminTwoFactorResetAction
{
    /**
     * @param AdminSecurityService       $security 操作者
     * @param AdminTwoFactorResetService $reset    対象と状態
     * @param AdminTwoFactorResetPolicy  $policy   認可
     */
    public function __construct(private AdminSecurityService $security, private AdminTwoFactorResetService $reset, private AdminTwoFactorResetPolicy $policy) {}

    /**
     * @param integer $actorId  操作者 ID
     * @param integer $targetId 対象 ID
     * @return array<string, mixed>
     */
    public function execute(int $actorId, int $targetId): array
    {
        return DB::transaction(function () use ($actorId, $targetId): array {
            $actor = $this->security->actor($actorId);
            $target = $this->reset->target($targetId);

            return $this->reset->state($target, $this->policy->allows($actor, $target));
        });
    }
}
