<?php

declare(strict_types=1);

namespace App\Domain\Content\Services;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Support\AdminListSort;
use App\Support\SqlLike;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * 管理コンテンツ一覧の共通絞り込み・並び順
 */
final class AdminContentListQueryService
{
    /**
     * 検索条件と安全な並び順を適用する
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>          $builder         コンテンツ検索
     * @param  AdminContentListCriteria $criteria        検索条件
     * @param  list<string>             $sortableColumns 並び替え可能列
     * @param  string                   $defaultColumn   既定列
     * @param  'asc'|'desc'             $defaultDir      既定方向
     */
    public function apply(
        Builder $builder,
        AdminContentListCriteria $criteria,
        array $sortableColumns,
        string $defaultColumn = 'updated_at',
        string $defaultDir = 'desc',
    ): void {
        if ($criteria->status !== null) {
            $builder->where('status', $criteria->status->value);
        }

        if ($criteria->query !== null) {
            $like = SqlLike::contains($criteria->query);
            $builder->where(function (Builder $nested) use ($like): void {
                $nested->where('title', 'like', $like)
                    ->orWhere('slug', 'like', $like);
            });
        }

        [$column, $direction] = AdminListSort::resolve(
            $criteria->sort,
            $criteria->dir,
            $sortableColumns,
            $defaultColumn,
            $defaultDir,
        );

        $builder->orderBy($column, $direction);
    }
}
