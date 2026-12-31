<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開記事一覧ハブの解決済み内容
 */
final readonly class ArticlesHubContent
{
    public string $introHtml;

    /**
     * @param  string                $title           ページタイトル
     * @param  string                $slug            URL スラッグ
     * @param  string|null           $eyebrow         見出し上ラベル
     * @param  string|null           $introHtml       導入 HTML（Page body）
     * @param  string|null           $metaTitle       Meta title
     * @param  string|null           $metaDescription Meta description
     * @param  PaginatedArticlesData $articles        記事一覧
     */
    public function __construct(
        public string $title,
        public string $slug,
        public ?string $eyebrow,
        ?string $introHtml,
        public ?string $metaTitle,
        public ?string $metaDescription,
        public PaginatedArticlesData $articles,
    ) {
        $this->introHtml = $introHtml ?? '';
    }
}
