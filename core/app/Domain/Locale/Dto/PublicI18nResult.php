<?php

declare(strict_types=1);

namespace App\Domain\Locale\Dto;

/**
 * 公開 i18n メタ（辞書本体は Web 同梱 JSON が基準）
 */
final readonly class PublicI18nResult
{
    /**
     * @param string                                   $locale           解決済み訪問者 locale
     * @param boolean                                  $i18nEnabled      公開多言語 ON（public_i18n_enabled）
     * @param string                                   $primaryLocale    主言語
     * @param string                                   $fallbackLocale   フォールバック言語
     * @param list<array{code: string, label: string}> $availableLocales 利用可能 Locale
     */
    public function __construct(
        public string $locale,
        public bool $i18nEnabled,
        public string $primaryLocale,
        public string $fallbackLocale,
        public array $availableLocales,
    ) {}
}
