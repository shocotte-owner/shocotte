<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

use App\Domain\User\Dto\UserResourceResult;

/**
 * 認証ユーザーの API 出力状態
 */
final readonly class AuthenticatedUserResult
{
    /**
     * @param  UserResourceResult $user      ユーザー出力状態
     * @param  list<string>       $abilities 権限一覧
     */
    public function __construct(
        public UserResourceResult $user,
        public array $abilities,
    ) {}
}
