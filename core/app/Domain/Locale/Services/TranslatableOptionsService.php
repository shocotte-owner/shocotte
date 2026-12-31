<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Support\AdminLocale;
use App\Support\PublicLocale;

/**
 * translatable 選択肢（list / locale マップ）の正規化と locale 解決
 *
 * @SuppressWarnings("PHPMD.ExcessiveClassComplexity")
 */
final readonly class TranslatableOptionsService
{
    /**
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale 設定
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * Wire 入力を保存用 locale マップへ正規化する
     *
     * @param mixed $value Wire 入力（list または locale マップ）
     * @return array<string, list<string>>|null
     */
    public function normalizeForStorage(mixed $value): ?array
    {
        if ($value === null) {
            return null;
        }

        if (is_array($value) && array_is_list($value)) {
            $options = $this->normalizeOptionList($value);
            if ($options === null) {
                return null;
            }

            return [$this->storagePrimaryLocale() => $options];
        }

        if (! is_array($value)) {
            return null;
        }

        return $this->normalizeOptionsLocaleMap($value);
    }

    /**
     * 訪問者 locale で選択肢配列を 1 組に解決する
     *
     * @param array<string, list<string>>|list<string>|null $stored        保存済み
     * @param string                                        $visitorLocale 訪問者 locale
     * @return list<string>|null
     */
    public function resolveList(mixed $stored, string $visitorLocale): ?array
    {
        if (! is_array($stored)) {
            return null;
        }

        if (array_is_list($stored)) {
            return $this->normalizeOptionList($stored);
        }

        /** @var array<string, mixed> $localeMap */
        $localeMap = $stored;

        $picked = $this->pickStoredList($localeMap, $visitorLocale);
        if ($picked !== null) {
            return $picked;
        }

        return $this->firstStoredList($localeMap);
    }

    /**
     * 管理 API Wire 向けに選択肢を整形する
     *
     * @param array<string, list<string>>|list<string>|null $stored 保存済み
     * @return list<string>|array<string, list<string>>|null
     */
    public function formatForAdminWire(mixed $stored): ?array
    {
        if (! is_array($stored)) {
            return null;
        }

        if (array_is_list($stored)) {
            $list = $this->normalizeOptionList($stored);

            return $list ?? [];
        }

        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return $this->resolveList($stored, $this->publicLocaleConfig->primaryLocale());
        }

        /** @var array<string, list<string>> $stored */
        return $stored;
    }

    /**
     * 保存時の主言語コードを返す
     */
    private function storagePrimaryLocale(): string
    {
        if (! $this->publicLocaleConfig->isMultilingualEnabled()) {
            return PublicLocale::fallback();
        }

        return $this->publicLocaleConfig->primaryLocale();
    }

    /**
     * @param array<string, mixed> $stored        保存済み options
     * @param string               $visitorLocale 訪問者 locale
     * @return list<string>|null
     */
    private function pickStoredList(array $stored, string $visitorLocale): ?array
    {
        $primary = $this->publicLocaleConfig->primaryLocale();
        $fallback = $this->publicLocaleConfig->fallbackLocale();
        $locale = $this->publicLocaleConfig->isMultilingualEnabled()
            ? $visitorLocale
            : PublicLocale::fallback();

        $picked = $stored[$locale] ?? $stored[$fallback] ?? $stored[$primary] ?? null;
        if (! is_array($picked)) {
            return null;
        }

        return $this->normalizeOptionList($picked);
    }

    /**
     * @param array<string, mixed> $stored
     * @return list<string>|null
     */
    private function firstStoredList(array $stored): ?array
    {
        foreach ($stored as $options) {
            if (! is_array($options)) {
                continue;
            }

            $list = $this->normalizeOptionList($options);
            if ($list !== null) {
                return $list;
            }
        }

        return null;
    }

    /**
     * @param array<string, mixed> $value
     * @return array<string, list<string>>|null
     */
    private function normalizeOptionsLocaleMap(array $value): ?array
    {
        $normalized = [];
        foreach ($value as $locale => $options) {
            if (! is_string($locale) || ! is_array($options)) {
                continue;
            }

            $code = trim($locale);
            if ($code === '' || ! AdminLocale::isValidLocaleTag($code)) {
                continue;
            }

            $list = $this->normalizeOptionList($options);
            if ($list !== null) {
                $normalized[$code] = $list;
            }
        }

        return $normalized === [] ? null : $normalized;
    }

    /**
     * @param array<int, mixed> $options
     * @return list<string>|null
     */
    private function normalizeOptionList(array $options): ?array
    {
        if (! array_is_list($options)) {
            return null;
        }

        $values = array_values(array_filter(
            array_map(
                static fn (mixed $value): string => is_string($value) ? trim($value) : '',
                $options,
            ),
            static fn (string $value): bool => $value !== '',
        ));

        return $values === [] ? null : $values;
    }

    /**
     * 公開多言語 OFF のとき、既存マップの他言語を残して主言語の選択肢を更新する
     *
     * ON のときは incoming をそのまま返す。incoming が null のときは選択肢を空にする
     *
     * @param array<string, list<string>>|null $incoming 正規化済みの入力
     * @param array<string, list<string>>|null $existing 保存済み locale マップ
     * @return array<string, list<string>>|null
     *
     * @SuppressWarnings("PHPMD.CyclomaticComplexity")
     * @SuppressWarnings("PHPMD.NPathComplexity")
     */
    public function preserveExistingLocalesWhenDisabled(?array $incoming, ?array $existing): ?array
    {
        if ($this->publicLocaleConfig->isMultilingualEnabled() || $incoming === null) {
            return $incoming;
        }

        $primary = $this->storagePrimaryLocale();
        $merged = [];
        if (is_array($existing) && ! array_is_list($existing)) {
            foreach ($existing as $locale => $list) {
                if (! is_string($locale) || ! is_array($list)) {
                    continue;
                }

                $normalized = $this->normalizeOptionList($list);
                if ($normalized !== null) {
                    $merged[$locale] = $normalized;
                }
            }
        }

        foreach ($incoming as $locale => $list) {
            if (! is_string($locale) || ! is_array($list)) {
                continue;
            }

            if ($locale !== $primary && ! array_key_exists($locale, $merged)) {
                continue;
            }

            $normalized = $this->normalizeOptionList($list);
            if ($normalized === null) {
                continue;
            }

            $merged[$locale] = $normalized;
        }

        return $merged === [] ? null : $merged;
    }
}
