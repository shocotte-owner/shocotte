<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開記事一覧の出力データ
 */
final readonly class PublicArticleSummaryData
{
    /**
     * @param integer     $id            記事ID
     * @param string      $title         タイトル
     * @param string      $slug          Slug
     * @param string|null $excerpt       抜粋
     * @param string|null $visibility    公開範囲
     * @param string|null $publishedAt   公開日時
     * @param string      $categoryLabel 代表カテゴリ名（バッジ用。未設定は空文字）
     * @param string      $tagLabel      代表タグ名（バッジ用。未設定は空文字）
     */
    public function __construct(
        public int $id,
        public string $title,
        public string $slug,
        public ?string $excerpt,
        public ?string $visibility,
        public ?string $publishedAt,
        public string $categoryLabel = '',
        public string $tagLabel = '',
    ) {}
}
