<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Services\AdminLoginChallengeService;

/** 同じブラウザーの未完了管理ログイン要求を返す */
final readonly class ShowAdminLoginChallengeAction
{
    /**
     * @param  AdminLoginChallengeService $challenges 認証要求
     */
    public function __construct(
        private AdminLoginChallengeService $challenges,
    ) {}

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     */
    public function execute(?int $challengeId, string $sessionId): ?AdminLoginChallengeState
    {
        if ($challengeId === null) {
            return null;
        }

        return $this->challenges->findOpen($challengeId, $sessionId);
    }
}
