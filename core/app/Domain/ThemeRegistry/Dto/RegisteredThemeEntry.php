<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Dto;

/**
 * 登録済みテーマ 1 件
 */
final readonly class RegisteredThemeEntry
{
    /**
     * @param  string      $slug          テーマ識別子
     * @param  string      $name          表示名
     * @param  string      $description   短い主題説明
     * @param  boolean     $coversMember  テーマ独自の会員ページ部品の有無
     * @param  boolean     $coversEc      テーマ独自の EC ページ部品の有無
     * @param  string      $version       バージョン
     * @param  string      $origin        Builtin または custom
     * @param  string|null $previewTopUrl TOP キャプチャの管理 API パス（無ければ null）
     */
    public function __construct(
        public string $slug,
        public string $name,
        public string $description,
        public bool $coversMember,
        public bool $coversEc,
        public string $version,
        public string $origin,
        public ?string $previewTopUrl,
    ) {}
}
