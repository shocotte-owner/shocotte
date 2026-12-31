<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Services\ArticleReadService;
use App\Models\Article;
use Illuminate\Support\Collection;

/**
 * 記事の表示順編集データを取得する
 */
final readonly class GetArticleOrderAction
{
    /**
     * @param ArticleReadService $articles 記事読み取り
     */
    public function __construct(
        private ArticleReadService $articles,
    ) {}

    /**
     * @return array{orderedIds: list<int>, revision: string}
     */
    public function execute(): array
    {
        return $this->articles->orderSnapshot();
    }

    /**
     * @param  list<int> $ids 記事 ID
     * @return Collection<int, Article>
     */
    public function items(array $ids): Collection
    {
        return $this->articles->orderItems($ids);
    }
}
