<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Support\AdminLocale;
use App\Support\PublicLocale;

/**
 * 記事・固定ページ等の translatable コンテンツの正規化と locale 解決
 *
 * @SuppressWarnings("PHPMD.ExcessiveClassComplexity")
 */
final readonly class TranslatableContentService
{
    /**
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale 設定
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * 保存用 locale マップへ正規化する
     *
     * @param mixed $value Wire 入力（string または locale マップ）
     * @return array<string, string>|null
     */
    public function normalizeForStorage(mixed $value): ?array
    {
        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            return [$this->storagePrimaryLocale() => $value];
        }

        if (! is_array($value)) {
            return null;
        }

        return $this->normalizeLocaleMap($value);
    }

    /**
     * @param array<string, mixed> $value
     * @return array<string, string>|null
     */
    private function normalizeLocaleMap(array $value): ?array
    {
        $normalized = [];
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! is_string($text)) {
                continue;
            }

            $code = trim($locale);
            if ($code === '' || ! AdminLocale::isValidLocaleTag($code)) {
                continue;
            }

            $normalized[$code] = $text;
        }

        if ($normalized === []) {
            return null;
        }

        return $normalized;
    }

    /**
     * モデル属性配列の translatable 列だけ保存形に正規化する
     *
     * @param array<string, mixed> $attributes 属性配列
     * @param list<string>         $keys       属性名（snake_case）
     * @return array<string, mixed>
     */
    public function normalizeAttributesForStorage(array $attributes, array $keys): array
    {
        foreach ($keys as $key) {
            if (! array_key_exists($key, $attributes)) {
                continue;
            }

            $normalized = $this->normalizeForStorage($attributes[$key]);
            if ($normalized === null) {
                $attributes[$key] = null;

                continue;
            }

            $attributes[$key] = $normalized;
        }

        return $attributes;
    }

    /**
     * 公開多言語 OFF のとき、既存マップの他言語を残して主言語を更新する
     *
     * ON のときは incoming をそのまま返す。incoming が null のときは列を空にする
     *
     * @param array<string, string>|null $incoming 正規化済みの入力
     * @param array<string, string>|null $existing 保存済み locale マップ
     * @return array<string, string>|null
     */
    public function preserveExistingLocalesWhenDisabled(?array $incoming, ?array $existing): ?array
    {
        if ($this->isMultilingualEnabled() || $incoming === null) {
            return $incoming;
        }

        $primary = $this->storagePrimaryLocale();
        $merged = $existing ?? [];

        foreach ($incoming as $locale => $text) {
            if (! is_string($locale) || ! is_string($text)) {
                continue;
            }

            if ($locale !== $primary && ! array_key_exists($locale, $merged)) {
                continue;
            }

            $merged[$locale] = $text;
        }

        return $merged === [] ? null : $merged;
    }

    /**
     * 訪問者 locale で 1 値に解決する
     *
     * @param array<string, string>|null $stored        保存済み locale マップ
     * @param string                     $visitorLocale 訪問者 locale
     */
    public function resolveString(
        ?array $stored,
        string $visitorLocale,
    ): ?string {
        if ($stored === null) {
            return null;
        }

        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return $this->pickFromMap($stored, PublicLocale::fallback(), PublicLocale::fallback());
        }

        return $this->pickFromMap(
            $stored,
            $visitorLocale,
            $this->publicLocaleConfig->fallbackLocale(),
        );
    }

    /**
     * 管理画面・内部表示用に主言語の 1 値へ解決する
     *
     * @param array<string, string>|null $stored
     */
    public function resolvePrimaryString(?array $stored): ?string
    {
        if ($stored === null) {
            return null;
        }

        return $this->pickFromMap(
            $stored,
            $this->publicLocaleConfig->primaryLocale(),
            $this->publicLocaleConfig->fallbackLocale(),
        );
    }

    /**
     * 管理 API の表示ラベル向けに Admin locale（app locale）で 1 値へ解決する
     *
     * SetAdminLocale 適用後の app()->getLocale() を優先し、未入力は公開フォールバックへ落ちる。
     * 公開多言語 OFF 時は主言語解決と同じ。
     *
     * @param array<string, string>|null $stored
     */
    public function resolveForAdminLocale(?array $stored): ?string
    {
        if ($stored === null) {
            return null;
        }

        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return $this->resolvePrimaryString($stored);
        }

        return $this->pickFromMap(
            $stored,
            app()->getLocale(),
            $this->publicLocaleConfig->fallbackLocale(),
        );
    }

    /**
     * 管理 API Wire 向けに整形する（OFF 時は string、ON 時は locale マップ）
     *
     * @param array<string, string>|null $stored
     * @return string|array<string, string>|null
     */
    public function formatForAdminWire(?array $stored): string|array|null
    {
        if ($stored === null) {
            return null;
        }

        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return $this->resolvePrimaryString($stored);
        }

        return $stored;
    }

    /**
     * 全 locale 値を連結した検索用文字列（メディア参照解決用）
     *
     * @param array<string, string>|null $stored
     */
    public function concatLocaleValues(?array $stored): string
    {
        if ($stored === null) {
            return '';
        }

        $parts = [];
        foreach ($stored as $text) {
            if (is_string($text) && $text !== '') {
                $parts[] = $text;
            }
        }

        return implode("\n", $parts);
    }

    /**
     * translatable 入力の検証に使う許可 locale コード（管理 Wire・公開多言語 OFF 時は主言語のみ）
     *
     * @return list<string>
     */
    public function allowedWireLocales(): array
    {
        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return [PublicLocale::fallback()];
        }

        return $this->publicLocaleConfig->configuredLocaleCodes();
    }

    /**
     * 公開多言語が有効か
     */
    public function isMultilingualEnabled(): bool
    {
        return $this->publicLocaleConfig->isMultilingualEnabled();
    }

    /**
     * テーマ取込など、設定の public_locales に載る言語を受け入れる許可リスト（ON/OFF を問わない）
     *
     * @return list<string>
     */
    public function allowedThemeContentLocales(): array
    {
        return $this->publicLocaleConfig->declaredLocaleCodes();
    }

    /**
     * locale マップから 1 値を選ぶ
     *
     * @param array<string, string> $map      Locale マップ
     * @param string                $locale   優先 locale
     * @param string                $fallback フォールバック locale
     */
    private function pickFromMap(array $map, string $locale, string $fallback): ?string
    {
        if (isset($map[$locale]) && $map[$locale] !== '') {
            return $map[$locale];
        }

        if (isset($map[$fallback]) && $map[$fallback] !== '') {
            return $map[$fallback];
        }

        foreach ($map as $text) {
            if ($text !== '') {
                return $text;
            }
        }

        return null;
    }

    /**
     * 保存時の主言語コードを返す
     */
    public function storagePrimaryLocale(): string
    {
        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return PublicLocale::fallback();
        }

        return $this->publicLocaleConfig->primaryLocale();
    }
}
