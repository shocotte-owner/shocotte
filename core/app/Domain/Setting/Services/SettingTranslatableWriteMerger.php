<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Member\Services\MemberMaintenanceMessageTranslatableService;
use App\Domain\PublicSite\Services\SitePublicCopyTranslatableService;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\PublicSiteFooterSettingKey;
use App\Enums\TopSectionsSettingKey;
use App\Enums\TransactionalMailSettingKey;
use JsonException;

/**
 * 管理設定の translatable スカラー値を、既存非主言語を残して保存形へ揃える
 */
final readonly class SettingTranslatableWriteMerger
{
    /**
     * @param TopSettingsTranslatableCodec $codec               Translatable encode/decode
     * @param TranslatableContentService   $translatableContent 多言語 ON/OFF・主言語
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * 多言語 OFF 時に主言語のみの再送でも既存 locale を落とさないようマージする
     *
     * @param  array<string, mixed> $settings 正規化済み settings
     * @param  SettingSnapshot      $before   保存前 snapshot
     * @return array<string, mixed>
     *
     * @throws JsonException JSON encode failed.
     */
    public function mergeIncoming(array $settings, SettingSnapshot $before): array
    {
        foreach ($this->scalarTranslatableKeys() as $key) {
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $settings[$key] = $this->mergeOne($settings[$key], $before->get($key));
        }

        return $settings;
    }

    /**
     * 1 キー分をマージして保存文字列にする
     *
     * @param mixed       $incoming    Wire / 保存候補
     * @param string|null $existingRaw 既存 DB 値
     *
     * @throws JsonException JSON encode failed.
     */
    private function mergeOne(mixed $incoming, ?string $existingRaw): string
    {
        if ($this->translatableContent->isMultilingualEnabled()) {
            return $this->encodeIncomingAsStored($incoming);
        }

        return $this->mergePreservingExistingWhenDisabled($incoming, $existingRaw);
    }

    /**
     * 多言語 ON 時は入力を保存文字列へ（string はそのまま）
     *
     * @param mixed $incoming Wire / 保存候補
     *
     * @throws JsonException JSON encode failed.
     */
    private function encodeIncomingAsStored(mixed $incoming): string
    {
        if (is_array($incoming)) {
            return $this->codec->encodeStoredText($this->codec->decodeWire($incoming));
        }

        return $incoming === null ? '' : (string) $incoming;
    }

    /**
     * 多言語 OFF 時、主言語更新でも既存の非主言語を残す
     *
     * @param mixed       $incoming    Wire / 保存候補
     * @param string|null $existingRaw 既存 DB 値
     *
     * @throws JsonException JSON encode failed.
     */
    private function mergePreservingExistingWhenDisabled(
        mixed $incoming,
        ?string $existingRaw,
    ): string {
        $incomingMap = is_array($incoming)
            ? $this->codec->decodeWire($incoming)
            : $this->codec->decodeStoredText($incoming === null ? null : (string) $incoming);
        $existingMap = $this->codec->decodeStoredText($existingRaw) ?? [];
        $primary = $this->translatableContent->storagePrimaryLocale();
        $merged = $existingMap;

        if ($incomingMap !== null) {
            foreach ($incomingMap as $locale => $text) {
                if ($locale === $primary || array_key_exists($locale, $existingMap)) {
                    $merged[$locale] = $text;
                }
            }
        }

        return $this->codec->encodeStoredText($merged === [] ? null : $merged);
    }

    /**
     * スカラー設定として locale マップを持つキー
     *
     * @return list<string>
     */
    private function scalarTranslatableKeys(): array
    {
        $keys = [
            MemberMaintenanceMessageTranslatableService::SETTING_KEY,
            MemberRegistrationLegalSettingKey::PrivacyHtml->value,
            MemberRegistrationLegalSettingKey::TermsHtml->value,
            PublicSiteFooterSettingKey::DescriptionHtml->value,
            PublicSiteFooterSettingKey::CopyrightHtml->value,
            TopSectionsSettingKey::MetaTitle->value,
            TopSectionsSettingKey::MetaDescription->value,
            SitePublicCopyTranslatableService::SITE_DESCRIPTION,
            SitePublicCopyTranslatableService::MAINTENANCE_MESSAGE,
        ];

        foreach (TransactionalMailSettingKey::shortTexts() as $key) {
            $keys[] = $key->value;
        }

        foreach (TransactionalMailSettingKey::htmlBodies() as $key) {
            $keys[] = $key->value;
        }

        return $keys;
    }
}
