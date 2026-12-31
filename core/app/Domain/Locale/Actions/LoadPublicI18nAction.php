<?php

declare(strict_types=1);

namespace App\Domain\Locale\Actions;

use App\Domain\Locale\Dto\PublicI18nResult;
use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Locale\Services\PublicLocaleService;
use App\Support\PublicLocale;
use Illuminate\Http\Request;

/** 公開 i18n メタを組み立てる */
final readonly class LoadPublicI18nAction
{
    /**
     * @param PublicLocaleService       $publicLocale       公開 locale 解決
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale 設定
     */
    public function __construct(
        private PublicLocaleService $publicLocale,
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * @param Request $request HTTP リクエスト
     */
    public function execute(Request $request): PublicI18nResult
    {
        $locale = $this->publicLocale->resolve($request);
        PublicLocale::apply($locale);

        $configuredCodes = $this->publicLocaleConfig->configuredLocaleCodes();

        return new PublicI18nResult(
            locale: $locale,
            i18nEnabled: $this->publicLocaleConfig->isMultilingualEnabled(),
            primaryLocale: $this->publicLocaleConfig->primaryLocale(),
            fallbackLocale: $this->publicLocaleConfig->fallbackLocale(),
            availableLocales: PublicLocale::availableLocalesWithLabelsForCodes($configuredCodes),
        );
    }
}
