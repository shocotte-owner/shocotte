<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Exceptions\MemberNotFound;
use App\Domain\Member\Services\MemberLoginHistoryReadService;
use App\Models\MemberLoginHistory;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * 管理画面向け会員ログイン履歴一覧（新しい順・ページネーション）
 *
 * 公開マイページの表示 ON/OFF は見ない。件数上限なし（保持無制限の全件を辿れる）
 */
final readonly class ListAdminMemberLoginHistoryAction
{
    /**
     * @param  MemberLoginHistoryReadService $loginHistoryRead ログイン履歴検索
     */
    public function __construct(
        private MemberLoginHistoryReadService $loginHistoryRead,
    ) {}

    /**
     * customer の履歴を新しい順にページングする。非会員は 404
     *
     * @param  User         $user    対象ユーザー（退会済み可）
     * @param  string|null  $query   単純検索（q）
     * @param  integer|null $perPage ページあたり件数
     * @return LengthAwarePaginator<int, MemberLoginHistory>
     */
    public function execute(
        User $user,
        ?string $query,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        if (! $user->isCustomer()) {
            throw new MemberNotFound;
        }

        return $this->loginHistoryRead->paginateForAdmin($user, $query, $perPage);
    }
}
