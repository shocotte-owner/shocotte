<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\Member\Services\MemberProfileService;
use App\Models\User;

/** 会員プロフィール更新 */
final readonly class UpdateMemberProfileAction
{
    /**
     * @param  MemberProfileService    $profile          プロフィール操作
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private MemberProfileService $profile,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  User                 $user          対象ユーザ
     * @param  array<string, mixed> $attributes    検証済み属性
     * @param  string|null          $visitorLocale 訪問者 locale（省略時は主言語）
     * @param  string|null          $clientIp      クライアント IP（操作履歴用）
     */
    public function execute(
        User $user,
        array $attributes,
        ?string $visitorLocale = null,
        ?string $clientIp = null,
    ): MemberProfileResult {
        $result = $this->profile->update($user, $attributes, $visitorLocale);
        $this->activityLogWrite->log(
            'member.profile.updated',
            $result->user,
            clientIp: $clientIp,
        );

        return $result;
    }
}
