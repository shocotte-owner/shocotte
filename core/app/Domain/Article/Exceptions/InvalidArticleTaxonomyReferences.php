<?php

declare(strict_types=1);

namespace App\Domain\Article\Exceptions;

use RuntimeException;

/**
 * 記事が参照するカテゴリ・タグが存在しない
 */
final class InvalidArticleTaxonomyReferences extends RuntimeException
{
    /**
     * @param  list<string> $fields 不正な入力フィールド
     */
    public function __construct(public readonly array $fields)
    {
        parent::__construct('Article taxonomy references are invalid.');
    }
}
