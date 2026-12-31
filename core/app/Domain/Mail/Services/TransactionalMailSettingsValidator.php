<?php

declare(strict_types=1);

namespace App\Domain\Mail\Services;

use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\TransactionalMailSettingKey;
use Illuminate\Support\Facades\Config;

/**
 * トランザクションメール文面の管理保存検証
 */
final readonly class TransactionalMailSettingsValidator
{
    /**
     * @param TopSettingsTranslatableCodec    $codec           Translatable encode/decode
     * @param TranslatableWireLocaleAllowList $localeAllowList 既存 locale 込み許可
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableWireLocaleAllowList $localeAllowList,
    ) {}

    /**
     * 管理保存時の検証
     *
     * @param  array<string, mixed> $settings 設定マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot（既存 locale 許可用）
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        return array_merge(
            self::validateAccentSetting($settings),
            $this->validateShortTextSettings($settings, $snapshot),
            $this->validateHtmlBodySettings($settings, $snapshot),
        );
    }

    /**
     * @param  array<string, mixed> $settings 設定マップ
     * @return array<string, list<string>>
     */
    private static function validateAccentSetting(array $settings): array
    {
        if (! array_key_exists(TransactionalMailSettingKey::AccentColor->value, $settings)) {
            return [];
        }

        $raw = trim((string) $settings[TransactionalMailSettingKey::AccentColor->value]);
        if ($raw === '' || TransactionalMailTemplateResolver::normalizeAccentColor($raw) !== null) {
            return [];
        }

        return [
            TransactionalMailSettingKey::AccentColor->value => [
                __('admin.mail.accent_color_invalid'),
            ],
        ];
    }

    /**
     * @param  array<string, mixed> $settings 設定マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    private function validateShortTextSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = [];
        foreach (TransactionalMailSettingKey::shortTexts() as $key) {
            if (! array_key_exists($key->value, $settings)) {
                continue;
            }
            $max = in_array($key, [
                TransactionalMailSettingKey::PasswordResetActionLabel,
                TransactionalMailSettingKey::VerifyEmailActionLabel,
            ], true)
                ? self::actionLabelMaxLength()
                : self::subjectMaxLength();
            $map = $this->decodeSettingWire($settings[$key->value]);
            $allowed = $this->allowedLocalesForKey($key->value, $snapshot);
            $fieldErrors = $this->codec->validateLocaleMapLengths($map, $max, $allowed);
            if ($fieldErrors !== []) {
                $errors[$key->value] = $fieldErrors;
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed> $settings 設定マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    private function validateHtmlBodySettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = [];
        $max = self::htmlMaxLength();
        foreach (TransactionalMailSettingKey::htmlBodies() as $key) {
            if (! array_key_exists($key->value, $settings)) {
                continue;
            }
            $map = $this->decodeSettingWire($settings[$key->value]);
            $allowed = $this->allowedLocalesForKey($key->value, $snapshot);
            $fieldErrors = $this->codec->validateLocaleMapLengths($map, $max, $allowed);
            if ($fieldErrors !== []) {
                $errors[$key->value] = $fieldErrors;
            }
        }

        return $errors;
    }

    /**
     * 当該キーの既存保存 locale を含めた許可リスト
     *
     * @param string          $key      設定キー
     * @param SettingSnapshot $snapshot 保存前 snapshot
     * @return list<string>
     */
    private function allowedLocalesForKey(string $key, SettingSnapshot $snapshot): array
    {
        $existing = $this->codec->decodeStoredText($snapshot->get($key));

        return $this->localeAllowList->includingExistingMap($existing);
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

    /** config の HTML 最大長 */
    private static function htmlMaxLength(): int
    {
        $configured = Config::get('shocotte.transactional_mail.html_max_length');

        return is_numeric($configured) ? (int) $configured : 20000;
    }

    /** config の件名最大長 */
    private static function subjectMaxLength(): int
    {
        $configured = Config::get('shocotte.transactional_mail.subject_max_length');

        return is_numeric($configured) ? (int) $configured : 200;
    }

    /** config のボタン文言最大長 */
    private static function actionLabelMaxLength(): int
    {
        $configured = Config::get('shocotte.transactional_mail.action_label_max_length');

        return is_numeric($configured) ? (int) $configured : 80;
    }
}
