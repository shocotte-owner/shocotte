<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Support\AdminLocale;
use JsonException;

/**
 * TOP 設定の translatable 文字列（meta・html bodyHtml）の encode / decode
 */
final readonly class TopSettingsTranslatableCodec
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * 設定値文字列を locale マップへ復号する
     *
     * @param string|null $raw 保存済み文字列
     * @return array<string, string>|null
     */
    public function decodeStoredText(?string $raw): ?array
    {
        if ($raw === null || trim($raw) === '') {
            return null;
        }

        $trimmed = trim($raw);
        if (str_starts_with($trimmed, '{')) {
            try {
                $decoded = json_decode($trimmed, true, 512, JSON_THROW_ON_ERROR);
                if (is_array($decoded) && ! array_is_list($decoded)) {
                    return $this->translatableContent->normalizeForStorage($decoded);
                }
            } catch (JsonException) {
                // プレーン文字列として扱う
            }
        }

        return $this->translatableContent->normalizeForStorage($trimmed);
    }

    /**
     * Wire 入力（string または locale マップ）を locale マップへ復号する
     *
     * @param mixed $wire Wire 入力
     * @return array<string, string>|null
     */
    public function decodeWire(mixed $wire): ?array
    {
        return $this->translatableContent->normalizeForStorage($wire);
    }

    /**
     * locale マップを設定保存用文字列へ encode する
     *
     * 複数 locale または非主言語のみのときは JSON。主言語 1 件だけならプレーン文字列
     * 管理 Wire 整形（OFF 時の主言語のみ）とは別（保存時に既存 locale を落とさない）
     *
     * @param array<string, string>|null $map Locale マップ
     *
     * @throws JsonException JSON encode failed.
     */
    public function encodeStoredText(?array $map): string
    {
        if ($map === null || $map === []) {
            return '';
        }

        if (count($map) === 1) {
            $locale = array_key_first($map);
            if (is_string($locale) && $locale === $this->translatableContent->storagePrimaryLocale()) {
                return $map[$locale];
            }
        }

        return json_encode($map, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * bodyHtml Wire を top_sections JSON 内の保存形へ encode する
     *
     * @param array<string, string>|null $map Locale マップ
     * @return string|array<string, string>
     */
    public function encodeBodyHtmlWire(?array $map): string|array
    {
        if ($map === null || $map === []) {
            return '';
        }

        $wire = $this->translatableContent->formatForAdminWire($map);
        if ($wire === null) {
            return '';
        }

        if (is_string($wire)) {
            return $wire;
        }

        return $wire;
    }

    /**
     * 保存済み文字列を訪問者 locale で 1 値に解決する
     *
     * @param string|null $raw           保存済み文字列
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveStoredText(?string $raw, string $visitorLocale): ?string
    {
        return $this->translatableContent->resolveString(
            $this->decodeStoredText($raw),
            $visitorLocale,
        );
    }

    /**
     * 保存済み文字列の全非空 locale 値を返す（メディア参照スキャン用）
     *
     * @param string|null $raw 保存済み文字列
     * @return list<string>
     */
    public function storedTextAllLocales(?string $raw): array
    {
        $map = $this->decodeStoredText($raw);
        if ($map === null) {
            $trimmed = trim((string) $raw);

            return $trimmed === '' ? [] : [$trimmed];
        }

        $values = [];
        foreach ($map as $text) {
            if ($text !== '') {
                $values[] = $text;
            }
        }

        return $values;
    }

    /**
     * bodyHtml Wire が保存可能な形か検証する
     *
     * @param mixed $wire BodyHtml Wire
     */
    public function isValidBodyHtmlWire(mixed $wire): bool
    {
        if (is_string($wire)) {
            return true;
        }

        if (! is_array($wire)) {
            return false;
        }

        $map = $this->decodeWire($wire);

        return $map !== null || $wire === [];
    }

    /**
     * bodyHtml Wire の locale キーが許可範囲内か検証する
     *
     * テーマ取込シードと同じく、サイト設定の public_locales に載る言語を ON/OFF 問わず許可する
     * 正規化前の Wire を見る（非文字列値を黙って落とさない）
     *
     * @param mixed $wire BodyHtml Wire
     * @return list<string>
     */
    public function validateBodyHtmlWireLocales(mixed $wire): array
    {
        if (is_string($wire)) {
            return [];
        }

        if (! is_array($wire) || array_is_list($wire)) {
            return [];
        }

        /** @var array<string, mixed> $wire */
        return $this->validateLocaleMapLengths(
            $wire,
            PHP_INT_MAX,
            $this->translatableContent->allowedThemeContentLocales(),
        );
    }

    /**
     * bodyHtml Wire を主言語で 1 値に解決する
     *
     * @param mixed $wire BodyHtml Wire
     */
    public function resolveBodyHtmlWirePrimary(mixed $wire): string
    {
        $resolved = $this->translatableContent->resolvePrimaryString(
            $this->decodeWire($wire),
        );

        return $resolved ?? '';
    }

    /**
     * bodyHtml Wire を訪問者 locale で 1 値に解決する
     *
     * @param mixed  $wire          BodyHtml Wire
     * @param string $visitorLocale 訪問者 locale
     */
    public function resolveBodyHtmlWire(mixed $wire, string $visitorLocale): string
    {
        $resolved = $this->translatableContent->resolveString(
            $this->decodeWire($wire),
            $visitorLocale,
        );

        return $resolved ?? '';
    }

    /**
     * bodyHtml Wire の全 locale 値を連結する（メディア参照スキャン用）
     *
     * @param mixed $wire BodyHtml Wire
     */
    public function concatBodyHtmlWire(mixed $wire): string
    {
        return $this->translatableContent->concatLocaleValues($this->decodeWire($wire));
    }

    /**
     * locale マップの各値が最大文字数以内か検証する
     *
     * @param array<string, mixed>|null $map     Locale マップ
     * @param integer                   $max     最大文字数
     * @param list<string>              $allowed 許可 locale
     * @return list<string> エラー文言列
     */
    public function validateLocaleMapLengths(
        ?array $map,
        int $max,
        array $allowed,
    ): array {
        if ($map === null) {
            return [];
        }

        $errors = [];
        foreach ($map as $locale => $text) {
            if (! is_string($locale) || ! AdminLocale::isValidLocaleTag($locale)) {
                $errors[] = __('admin.settings_validation.locale_code_invalid');

                continue;
            }

            if (! in_array($locale, $allowed, true)) {
                $errors[] = __('admin.settings_validation.locale_not_allowed', [
                    'locale' => $locale,
                ]);

                continue;
            }

            if (! is_string($text)) {
                $errors[] = __('admin.settings_validation.locale_value_not_string', [
                    'locale' => $locale,
                ]);

                continue;
            }

            if (mb_strlen($text) > $max) {
                $errors[] = __('admin.settings_validation.field_too_long', ['max' => $max]);
            }
        }

        return $errors;
    }
}
