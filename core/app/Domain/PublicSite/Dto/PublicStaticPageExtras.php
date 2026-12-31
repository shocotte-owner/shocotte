<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 通常固定ページの任意飾り（eyebrow / lead / hero / CTA）
 */
final readonly class PublicStaticPageExtras
{
    /**
     * @param string|null $eyebrow      タイトル上の短いラベル
     * @param string|null $lead         タイトル直下の短いリード
     * @param string|null $heroMediaUrl ヒーロー画像の公開 URL
     * @param string|null $ctaLabel     ページ固有 CTA のラベル
     * @param string|null $ctaHref      ページ固有 CTA のリンク
     */
    public function __construct(
        public ?string $eyebrow,
        public ?string $lead,
        public ?string $heroMediaUrl,
        public ?string $ctaLabel,
        public ?string $ctaHref,
    ) {}
}
