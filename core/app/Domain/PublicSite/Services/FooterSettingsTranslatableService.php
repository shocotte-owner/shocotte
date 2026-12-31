<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\PublicSiteFooterSettingKey;

/**
 * 公開フッター 3 キー（HTML 2 + link columns）の translatable 検証と公開解決
 */
final readonly class FooterSettingsTranslatableService
{
    /**
     * @param FooterLinkColumnsTranslatableService $linkColumns     Link columns
     * @param TopSettingsTranslatableCodec         $codec           Translatable encode/decode
     * @param TranslatableWireLocaleAllowList      $localeAllowList 既存 locale 込み許可
     */
    public function __construct(
        private FooterLinkColumnsTranslatableService $linkColumns,
        private TopSettingsTranslatableCodec $codec,
        private TranslatableWireLocaleAllowList $localeAllowList,
    ) {}

    /**
     * 管理保存時のフッター translatable 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = $this->linkColumns->validateAdminSettings($settings, $snapshot);

        foreach ([
            PublicSiteFooterSettingKey::DescriptionHtml,
            PublicSiteFooterSettingKey::CopyrightHtml,
        ] as $keyEnum) {
            $key = $keyEnum->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $map = $this->codec->decodeStoredText((string) $settings[$key]);
            $allowed = $this->localeAllowList->includingExistingMap(
                $this->codec->decodeStoredText($snapshot->get($key)),
            );
            $fieldErrors = $this->codec->validateLocaleMapLengths(
                $map,
                PHP_INT_MAX,
                $allowed,
            );
            if ($fieldErrors !== []) {
                $errors[$key] = $fieldErrors;
            }
        }

        return $errors;
    }

    /**
     * 保存済み HTML 設定値を訪問者 locale で 1 値に解決する
     *
     * @param string|null $raw           保存済み文字列
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveStoredHtml(?string $raw, string $visitorLocale): string
    {
        return $this->codec->resolveStoredText($raw, $visitorLocale) ?? '';
    }

    /**
     * link columns JSON を訪問者 locale で解決する
     *
     * @param string|null $json          保存済み JSON
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveLinkColumnsForPublic(?string $json, string $visitorLocale): string
    {
        return $this->linkColumns->resolveForPublic($json, $visitorLocale);
    }

    /**
     * 保存済み HTML の全 locale 値を返す（メディア参照スキャン用）
     *
     * @param string|null $raw 保存済み文字列
     * @return list<string>
     */
    public function storedHtmlAllLocales(?string $raw): array
    {
        return $this->codec->storedTextAllLocales($raw);
    }
}
