<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Contracts\AdminLangOverlayMerger;
use App\Support\AdminLocale;

/**
 * 管理 locale の適用（モジュール翻訳オーバーレイ込み）
 */
final readonly class AdminLocaleApplicationService
{
    /**
     * @param AdminLangOverlayMerger $langOverlays モジュール翻訳オーバーレイ
     */
    public function __construct(
        private AdminLangOverlayMerger $langOverlays,
    ) {}

    /**
     * 指定 locale を適用し、モジュール翻訳を admin へ載せる
     *
     * @param string $locale 適用する locale コード
     */
    public function apply(string $locale): void
    {
        AdminLocale::applyWithOverlays(
            $locale,
            $this->langOverlays->mergeIntoAdmin(...),
        );
    }
}
