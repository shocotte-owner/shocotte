<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Services;

use App\Domain\ActivityLog\Dto\ActivityLogReadResult;
use App\Domain\ActivityLog\Dto\AdminActivityListCriteria;
use App\Domain\User\Services\UserDisplayName;
use App\Models\ActivityLog;
use App\Support\AdminListPerPage;
use App\Support\AdminListSort;
use App\Support\SqlLike;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * 操作履歴の検索と表示状態の構築
 */
final class ActivityLogReadService
{
    /** @var list<string> */
    private const array SORTABLE_COLUMNS = [
        'id',
        'action',
        'created_at',
        'user_id',
    ];

    /**
     * 管理操作履歴を検索して表示名計算済みResultを返す
     *
     * @param  AdminActivityListCriteria $criteria 一覧絞込・ソート
     * @param  integer|null              $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, ActivityLogReadResult>
     */
    public function paginateAdmin(
        AdminActivityListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = ActivityLog::query()->with('user:id,name,email');
        $this->applyFilters($builder, $criteria);
        $this->applyOrder($builder, $criteria);
        $logs = $builder->paginate(
            AdminListPerPage::normalize($perPage),
        );

        return $logs->through(static function (ActivityLog $log): ActivityLogReadResult {
            $user = $log->user;

            return new ActivityLogReadResult(
                activityLog: $log,
                userId: $user?->id,
                userDisplayName: $user === null
                    ? null
                    : UserDisplayName::label($user->name, $user->email),
            );
        });
    }

    /**
     * action / user_id の絞込をクエリに適用する
     *
     * @param  Builder<ActivityLog>      $builder  クエリ
     * @param  AdminActivityListCriteria $criteria 一覧条件
     */
    private function applyFilters(Builder $builder, AdminActivityListCriteria $criteria): void
    {
        if ($criteria->description !== null) {
            $builder->where('action', 'like', SqlLike::contains($criteria->description));
        }

        if ($criteria->causer !== null) {
            $builder->where('user_id', $criteria->causer);
        }
    }

    /**
     * 日時と ID を同方向で確定する。列ソート時は指定列のあと ID で安定化する
     *
     * @param  Builder<ActivityLog>      $builder  クエリ
     * @param  AdminActivityListCriteria $criteria 一覧条件
     */
    private function applyOrder(Builder $builder, AdminActivityListCriteria $criteria): void
    {
        [$column, $dir] = $this->resolveOrder($criteria);
        if ($column === 'id' || $column === 'created_at') {
            $builder->orderBy('created_at', $dir)->orderBy('id', $dir);

            return;
        }

        $builder->orderBy($column, $dir)->orderBy('id', $dir);
    }

    /**
     * ホワイトリスト検証済みの orderBy 引数を返す
     *
     * @param  AdminActivityListCriteria $criteria 一覧条件
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    private function resolveOrder(AdminActivityListCriteria $criteria): array
    {
        $sort = match ($criteria->sort) {
            'description' => 'action',
            'causer' => 'userId',
            default => $criteria->sort,
        };

        return AdminListSort::resolve(
            $sort,
            $criteria->dir,
            self::SORTABLE_COLUMNS,
            'id',
            'asc',
        );
    }
}
