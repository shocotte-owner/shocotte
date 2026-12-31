<?php

declare(strict_types=1);

namespace App\Domain\Locale\Dto;

/**
 * 管理 i18n 辞書・メタ
 */
final readonly class AdminI18nResult
{
    /**
     * @param  string                                   $locale           解決済み表示 locale
     * @param  string                                   $appLocale        アプリ既定 locale
     * @param  string                                   $appTimezone      アプリタイムゾーン
     * @param  list<array{code: string, label: string}> $availableLocales 利用可能 locale
     * @param  array{allowed: list<int>, default: int}  $listPerPage      一覧件数設定
     * @param  array<string, mixed>                     $translations     Admin 辞書
     */
    public function __construct(
        public string $locale,
        public string $appLocale,
        public string $appTimezone,
        public array $availableLocales,
        public array $listPerPage,
        public array $translations,
    ) {}
}
