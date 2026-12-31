<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Exceptions\ArticleOrderConflict;
use App\Domain\Article\Services\ArticleWriteService;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 記事の表示順を一括保存する
 */
final readonly class ReorderArticlesAction
{
    /**
     * @param ArticleWriteService $articles 記事書き込み
     */
    public function __construct(
        private ArticleWriteService $articles,
    ) {}

    /**
     * @param list<int> $orderedIds 先頭から順に並べた全記事 ID
     * @param string    $revision   取得時の順序 revision
     *
     * @throws ArticleOrderConflict Revision が古い場合
     * @throws ValidationException  ID が重複・欠落・未知の場合
     * @throws Throwable            永続化に失敗した場合
     */
    public function execute(array $orderedIds, string $revision): void
    {
        $this->articles->reorder($orderedIds, $revision);
    }
}
