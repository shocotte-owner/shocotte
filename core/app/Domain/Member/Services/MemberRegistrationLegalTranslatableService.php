<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\MemberRegistrationLegalSettingKey;
use JsonException;

/**
 * 会員登録規約 HTML 2 キーの translatable 検証と公開解決
 */
final readonly class MemberRegistrationLegalTranslatableService
{
    /**
     * @param TopSettingsTranslatableCodec    $codec               Translatable encode/decode
     * @param TranslatableContentService      $translatableContent 許可 locale
     * @param TranslatableWireLocaleAllowList $localeAllowList     既存 locale 込み許可
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableContentService $translatableContent,
        private TranslatableWireLocaleAllowList $localeAllowList,
    ) {}

    /**
     * 管理保存時の規約 HTML translatable 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = [];

        foreach ([
            MemberRegistrationLegalSettingKey::PrivacyHtml,
            MemberRegistrationLegalSettingKey::TermsHtml,
        ] as $keyEnum) {
            $key = $keyEnum->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $map = $this->decodeSettingWire($settings[$key]);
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
     * 版テーブル保存・比較用に canonical 保存形へ正規化する
     *
     * 単言語 string と locale マップ JSON は decode → encode で同一形に揃える
     *
     * @param string|null $raw 保存済み文字列
     *
     * @throws JsonException JSON encode failed.
     */
    public function canonicalStoredSnapshot(?string $raw): string
    {
        return $this->codec->encodeStoredText($this->codec->decodeStoredText($raw));
    }

    /**
     * 保存済み HTML を主言語で 1 値に解決する
     *
     * @param string|null $raw 保存済み文字列
     */
    public function resolvePrimaryStoredHtml(?string $raw): string
    {
        $map = $this->codec->decodeStoredText($raw);

        return $this->translatableContent->resolvePrimaryString($map) ?? '';
    }

    /**
     * Wire 入力を主言語で 1 値に解決する（管理保存検証用）
     *
     * @param mixed $wire Wire 入力
     */
    public function resolveWirePrimary(mixed $wire): string
    {
        if (is_array($wire)) {
            return $this->codec->resolveBodyHtmlWirePrimary($wire);
        }

        if ($wire === null) {
            return '';
        }

        return $this->resolvePrimaryStoredHtml((string) $wire);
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

    /**
     * Wire / 保存文字列を locale マップへ復号する
     *
     * @param mixed $wire 設定値
     * @return array<string, string>|null
     */
    private function decodeSettingWire(mixed $wire): ?array
    {
        if (is_array($wire)) {
            return $this->codec->decodeWire($wire);
        }

        if ($wire === null) {
            return null;
        }

        return $this->codec->decodeStoredText((string) $wire);
    }
}
