<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Actions;

use App\Domain\User\Services\UserReadService;
use Illuminate\Support\Collection;

/** 操作履歴フィルタ用の実行者一覧（id / name） */
final readonly class ListAdminActivityCauserOptionsAction
{
    /**
     * @param  UserReadService $userRead ユーザー検索
     */
    public function __construct(private UserReadService $userRead) {}

    /**
     * @param  string|null $q 名前の検索語。空なら候補なし
     * @return Collection<int, array{id: int, name: string}>
     */
    public function execute(?string $q): Collection
    {
        return $this->userRead->listActivityCauserOptions($q);
    }
}
