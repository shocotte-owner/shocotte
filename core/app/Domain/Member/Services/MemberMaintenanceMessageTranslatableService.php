<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Dto\SettingSnapshot;

/**
 * 会員メンテナンスメッセージの translatable 検証と公開解決
 */
final readonly class MemberMaintenanceMessageTranslatableService
{
    public const string ENABLED_KEY = 'member_maintenance_enabled';

    public const string SETTING_KEY = 'member_maintenance_message';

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
     * 管理保存時のメンテナンスメッセージ translatable 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = $this->validateEnabledFlag($settings);
        if (! array_key_exists(self::SETTING_KEY, $settings)) {
            return $errors;
        }

        $map = $this->decodeSettingWire($settings[self::SETTING_KEY]);
        $allowed = $this->localeAllowList->includingExistingMap(
            $this->codec->decodeStoredText($snapshot->get(self::SETTING_KEY)),
        );
        $fieldErrors = $this->codec->validateLocaleMapLengths(
            $map,
            PHP_INT_MAX,
            $allowed,
        );

        if ($fieldErrors === []) {
            return $errors;
        }

        $errors[self::SETTING_KEY] = $fieldErrors;

        return $errors;
    }

    /**
     * 会員機能メンテナンスのスイッチは 0 または 1 だけ
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    private function validateEnabledFlag(array $settings): array
    {
        if (! array_key_exists(self::ENABLED_KEY, $settings)) {
            return [];
        }

        $value = $settings[self::ENABLED_KEY];
        if ($value === '0' || $value === '1') {
            return [];
        }

        return [
            self::ENABLED_KEY => [
                __('admin.settings_validation.member_maintenance_enabled_invalid'),
            ],
        ];
    }

    /**
     * 保存済み設定値を訪問者 locale で 1 値に解決する
     *
     * @param string|null $raw           保存済み文字列
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveStoredText(?string $raw, string $visitorLocale): string
    {
        return $this->codec->resolveStoredText($raw, $visitorLocale) ?? '';
    }

    /**
     * 保存済み文字列を主言語で 1 値に解決する
     *
     * @param string|null $raw 保存済み文字列
     */
    public function resolvePrimaryStoredText(?string $raw): string
    {
        $map = $this->codec->decodeStoredText($raw);

        return $this->translatableContent->resolvePrimaryString($map) ?? '';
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
