<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Dto;

/**
 * 公開フォーム定義
 */
final readonly class PublicFormResult
{
    /**
     * @param  integer                    $id              ページID
     * @param  string                     $title           タイトル
     * @param  string                     $slug            Slug
     * @param  string|null                $eyebrow         見出し上ラベル
     * @param  string|null                $body            本文（リード相当）
     * @param  string|null                $metaTitle       SEOタイトル
     * @param  string|null                $metaDescription SEO説明
     * @param  string                     $successMessage  送信完了文
     * @param  list<array<string, mixed>> $parts           公開パーツ
     */
    public function __construct(
        public int $id,
        public string $title,
        public string $slug,
        public ?string $eyebrow,
        public ?string $body,
        public ?string $metaTitle,
        public ?string $metaDescription,
        public string $successMessage,
        public array $parts,
    ) {}
}
