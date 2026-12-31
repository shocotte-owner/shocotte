<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Domain\Media\Dto\AdminMediaListCriteria;
use App\Models\Media;
use App\Support\AdminListPerPage;
use App\Support\AdminListSort;
use App\Support\SqlLike;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * メディアの検索・一覧
 */
final class MediaReadService
{
    /** @var list<string> */
    private const array SORTABLE_COLUMNS = [
        'created_at',
        'original_name',
        'size',
        'mime_type',
    ];

    /**
     * ID で 1 件取得する。無ければ null
     *
     * @param integer $id メディア ID
     */
    public function findById(int $id): ?Media
    {
        return Media::query()->find($id);
    }

    /**
     * 管理メディア一覧を検索する
     *
     * @param  AdminMediaListCriteria $criteria 一覧絞込・ソート
     * @param  integer|null           $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, Media>
     */
    public function paginateAdmin(
        AdminMediaListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = Media::query();
        $this->applyFilters($builder, $criteria);
        [$column, $dir] = $this->resolveOrder($criteria);

        return $builder
            ->orderBy($column, $dir)
            ->paginate(AdminListPerPage::normalize($perPage));
    }

    /**
     * original_name / mime_type の絞込をクエリに適用する
     *
     * @param  Builder<Media>         $builder  クエリ
     * @param  AdminMediaListCriteria $criteria 一覧条件
     */
    private function applyFilters(Builder $builder, AdminMediaListCriteria $criteria): void
    {
        if ($criteria->mime !== null) {
            $builder->where('mime_type', 'like', SqlLike::prefix($criteria->mime));
        }

        if ($criteria->q === null) {
            return;
        }

        $builder->where('original_name', 'like', SqlLike::contains($criteria->q));
    }

    /**
     * ホワイトリスト検証済みの orderBy 引数を返す
     *
     * @param  AdminMediaListCriteria $criteria 一覧条件
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    private function resolveOrder(AdminMediaListCriteria $criteria): array
    {
        $sort = $criteria->sort === 'name' ? 'originalName' : $criteria->sort;

        return AdminListSort::resolve(
            $sort,
            $criteria->dir,
            self::SORTABLE_COLUMNS,
            'created_at',
            'desc',
        );
    }
}
