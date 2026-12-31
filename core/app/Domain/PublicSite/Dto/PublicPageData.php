<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開固定ページの出力データ
 */
final readonly class PublicPageData
{
    /**
     * @param string                 $title           タイトル
     * @param string                 $slug            Slug
     * @param PublicStaticPageExtras $extras          任意飾り（eyebrow / lead / hero / CTA）
     * @param string|null            $body            本文
     * @param string|null            $metaTitle       Meta title
     * @param string|null            $metaDescription Meta description
     * @param string                 $visibility      公開範囲
     * @param string|null            $publishedAt     公開日時
     */
    public function __construct(
        public string $title,
        public string $slug,
        public PublicStaticPageExtras $extras,
        public ?string $body,
        public ?string $metaTitle,
        public ?string $metaDescription,
        public string $visibility,
        public ?string $publishedAt,
    ) {}
}
