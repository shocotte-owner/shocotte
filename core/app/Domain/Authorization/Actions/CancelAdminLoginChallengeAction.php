<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Services\AdminLoginChallengeService;

/** 未完了の管理ログイン要求を破棄する */
final readonly class CancelAdminLoginChallengeAction
{
    /**
     * @param  AdminLoginChallengeService $challenges 認証要求
     */
    public function __construct(
        private AdminLoginChallengeService $challenges,
    ) {}

    /**
     * 破棄できたら true
     *
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     */
    public function execute(?int $challengeId, string $sessionId): bool
    {
        if ($challengeId === null) {
            return false;
        }

        return $this->challenges->cancel($challengeId, $sessionId);
    }
}
