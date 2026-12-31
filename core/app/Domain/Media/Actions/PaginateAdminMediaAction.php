<?php

declare(strict_types=1);

namespace App\Domain\Media\Actions;

use App\Domain\Media\Dto\AdminMediaListCriteria;
use App\Domain\Media\Services\MediaReadService;
use App\Domain\Media\Services\MediaUsageResolver;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面メディア一覧（利用中情報付き） */
final readonly class PaginateAdminMediaAction
{
    /**
     * @param  MediaReadService   $mediaRead  メディア検索
     * @param  MediaUsageResolver $mediaUsage 利用箇所解決
     */
    public function __construct(
        private MediaReadService $mediaRead,
        private MediaUsageResolver $mediaUsage,
    ) {}

    /**
     * @param  AdminMediaListCriteria $criteria 一覧絞込・ソート
     * @param  integer|null           $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, array<string, mixed>>
     */
    public function execute(
        AdminMediaListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $media = $this->mediaRead->paginateAdmin($criteria, $perPage);
        $paths = $media->getCollection()->pluck('path')->filter()->values()->all();
        /** @var list<string> $paths */
        $usage = $this->mediaUsage->resolve($paths);

        $media->through(function (Media $item) use ($usage): array {
            $path = (string) $item->path;
            $usedIn = $usage[$path] ?? [];

            return (new MediaResource($item))->withUsedIn($usedIn)->resolve();
        });

        return $media;
    }
}
