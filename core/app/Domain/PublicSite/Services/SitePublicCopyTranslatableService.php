<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\SiteMaintenanceSettingKey;

/**
 * サイト説明・公開メンテナンスメッセージの translatable 検証と公開解決
 */
final readonly class SitePublicCopyTranslatableService
{
    public const string SITE_DESCRIPTION = 'site_description';

    public const string MAINTENANCE_MESSAGE = 'site_maintenance_message';

    /**
     * @param TopSettingsTranslatableCodec    $codec           Translatable encode/decode
     * @param TranslatableWireLocaleAllowList $localeAllowList 既存 locale 込み許可
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableWireLocaleAllowList $localeAllowList,
    ) {}

    /**
     * 言語別保存の対象キー
     *
     * @return list<string>
     */
    public function keys(): array
    {
        return [
            self::SITE_DESCRIPTION,
            self::MAINTENANCE_MESSAGE,
        ];
    }

    /**
     * 管理保存時のサイト説明と案内文を検証する
     *
     * 文字列は主言語の 1 値、配列は言語マップとして扱う
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = [];
        foreach ($this->keys() as $key) {
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $fieldErrors = $this->validateOne(
                $key,
                $settings[$key],
                $snapshot->get($key),
            );
            if ($fieldErrors !== []) {
                $errors[$key] = $fieldErrors;
            }
        }

        return $errors;
    }

    /**
     * 保存済み文字列を訪問者 locale で 1 値に解決する
     *
     * @param string|null $raw           保存済み文字列
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveStoredText(?string $raw, string $visitorLocale): string
    {
        return $this->codec->resolveStoredText($raw, $visitorLocale) ?? '';
    }

    /**
     * @param  string      $key         設定キー
     * @param  mixed       $value       入力値
     * @param  string|null $existingRaw 保存前の値
     * @return list<string>
     */
    private function validateOne(string $key, mixed $value, ?string $existingRaw): array
    {
        if (! is_string($value) && ! is_array($value)) {
            return [$this->invalidTypeMessage($key)];
        }

        $map = is_array($value)
            ? $this->codec->decodeWire($value)
            : $this->codec->decodeStoredText($value);
        $allowed = $this->localeAllowList->includingExistingMap(
            $this->codec->decodeStoredText($existingRaw),
        );
        $max = $key === self::MAINTENANCE_MESSAGE
            ? SiteMaintenanceSettingKey::MESSAGE_MAX_LENGTH
            : PHP_INT_MAX;

        return $this->codec->validateLocaleMapLengths($map, $max, $allowed);
    }

    /**
     * 文字列でも言語マップでもないときのメッセージ
     *
     * @param string $key 設定キー
     */
    private function invalidTypeMessage(string $key): string
    {
        if ($key === self::MAINTENANCE_MESSAGE) {
            return __('admin.settings_validation.site_maintenance_message_invalid');
        }

        return __('admin.settings_validation.site_description_invalid');
    }
}
