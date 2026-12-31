<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\Member\Services\MemberProfileService;
use App\Models\User;

/**
 * 会員プロフィール取得
 */
final readonly class ShowMemberProfileAction
{
    /**
     * @param  MemberProfileService $profile プロフィール操作
     */
    public function __construct(
        private MemberProfileService $profile,
    ) {}

    /**
     * @param  User        $user          対象会員
     * @param  string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function execute(User $user, ?string $visitorLocale = null): MemberProfileResult
    {
        return $this->profile->show($user, $visitorLocale);
    }
}
