<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Dto\AuthenticatedUserResult;
use App\Domain\Authorization\Services\AuthenticatedUserResolveService;
use App\Models\User;

/**
 * 認証ユーザーと権限の API 出力状態を解決する（HTTP 入口）
 */
final readonly class ResolveAuthenticatedUserAction
{
    /**
     * @param AuthenticatedUserResolveService $resolveService 認証ユーザー状態
     */
    public function __construct(
        private AuthenticatedUserResolveService $resolveService,
    ) {}

    /**
     * @param User        $user          対象ユーザー
     * @param string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function execute(User $user, ?string $visitorLocale = null): AuthenticatedUserResult
    {
        return $this->resolveService->resolve($user, $visitorLocale);
    }
}
