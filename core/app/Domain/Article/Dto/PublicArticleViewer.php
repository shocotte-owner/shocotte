<?php

declare(strict_types=1);

namespace App\Domain\Article\Dto;

/**
 * 公開記事閲覧者のHTTP認証状態
 */
final readonly class PublicArticleViewer
{
    /**
     * @param  boolean $authenticated Cookie認証済みか
     */
    public function __construct(public bool $authenticated) {}
}
