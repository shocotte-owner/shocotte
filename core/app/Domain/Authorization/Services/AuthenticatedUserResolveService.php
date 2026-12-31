<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Contracts\AuthorizationGate;
use App\Domain\Authorization\Dto\AuthenticatedUserResult;
use App\Domain\User\Services\UserResourceService;
use App\Models\User;

/**
 * 認証ユーザーと権限の API 出力状態を解決する
 */
final readonly class AuthenticatedUserResolveService
{
    /**
     * @param AuthorizationGate   $authorization 認可ゲート
     * @param UserResourceService $userResource  ユーザー出力状態
     */
    public function __construct(
        private AuthorizationGate $authorization,
        private UserResourceService $userResource,
    ) {}

    /**
     * @param User        $user          対象ユーザー
     * @param string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function resolve(User $user, ?string $visitorLocale = null): AuthenticatedUserResult
    {
        return new AuthenticatedUserResult(
            user: $this->userResource->resolve($user, $visitorLocale),
            abilities: $this->authorization->abilitiesFor($user),
        );
    }
}
