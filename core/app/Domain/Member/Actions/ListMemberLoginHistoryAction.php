<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberLoginHistoryReadService;
use App\Models\MemberLoginHistory;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * 会員マイページ向けログイン履歴一覧（新しい順）
 */
final readonly class ListMemberLoginHistoryAction
{
    /**
     * @param  MemberLoginHistoryReadService $loginHistoryRead ログイン履歴検索
     */
    public function __construct(
        private MemberLoginHistoryReadService $loginHistoryRead,
    ) {}

    /**
     * 表示 ON のときだけ履歴を返し、OFF のときは空コレクション
     *
     * @param  User $user 会員ユーザー
     * @return Collection<int, MemberLoginHistory>
     */
    public function execute(User $user): Collection
    {
        return $this->loginHistoryRead->listForMember($user);
    }
}
