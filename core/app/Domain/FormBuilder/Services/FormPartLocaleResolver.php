<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;
use Illuminate\Container\Container;
use Illuminate\Foundation\Application;

/**
 * form_parts の label / options を訪問者 locale で 1 値に解決する
 */
final class FormPartLocaleResolver
{
    /**
     * label を 1 文字列へ解決する
     *
     * @param mixed                           $label         Wire / 保存済み label
     * @param string|null                     $visitorLocale 訪問者 locale
     * @param TranslatableContentService|null $translatable  Translatable 解決
     */
    public static function resolveLabel(
        mixed $label,
        ?string $visitorLocale,
        ?TranslatableContentService $translatable,
    ): string {
        if (is_string($label)) {
            return self::resolveBakedLabel(trim($label));
        }

        if (is_array($label) && $translatable !== null && $visitorLocale !== null) {
            /** @var array<string, string> $label */
            return $translatable->resolveString($label, $visitorLocale) ?? '';
        }

        if (is_array($label)) {
            foreach ($label as $text) {
                if (is_string($text) && trim($text) !== '') {
                    return trim($text);
                }
            }
        }

        return '';
    }

    /**
     * options を 1 組の選択肢配列へ解決する
     *
     * @param mixed                           $options        Wire / 保存済み options
     * @param string|null                     $visitorLocale  訪問者 locale
     * @param TranslatableOptionsService|null $optionsService 選択肢 Translatable 解決
     * @return list<string>|null
     */
    public static function resolveOptions(
        mixed $options,
        ?string $visitorLocale,
        ?TranslatableOptionsService $optionsService,
    ): ?array {
        if ($options === null) {
            return null;
        }

        if (is_array($options) && array_is_list($options)) {
            return self::normalizeOptionList($options);
        }

        if (! is_array($options)) {
            return null;
        }

        if ($optionsService !== null && $visitorLocale !== null) {
            $resolved = $optionsService->resolveList($options, $visitorLocale);
            if ($resolved !== null) {
                return $resolved;
            }
        }

        return self::firstOptionListInMap($options);
    }

    /**
     * @param array<int, mixed> $options
     * @return list<string>|null
     */
    private static function normalizeOptionList(array $options): ?array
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
     * @param array<string, mixed> $options
     * @return list<string>|null
     */
    private static function firstOptionListInMap(array $options): ?array
    {
        foreach ($options as $list) {
            if (! is_array($list)) {
                continue;
            }

            $normalized = self::normalizeOptionList($list);
            if ($normalized !== null) {
                return $normalized;
            }
        }

        return null;
    }

    /**
     * 辞書未ロード時に焼き付いた admin UI キー（ui.*）を翻訳する
     *
     * @param  string $label ラベル（本文または ui.* キー）
     */
    private static function resolveBakedLabel(string $label): string
    {
        if ($label === '' || ! str_starts_with($label, 'ui.')) {
            return $label;
        }

        $app = Container::getInstance();
        if (! $app instanceof Application || ! $app->bound('translator')) {
            return $label;
        }

        $key = 'admin.'.$label;
        $translated = trans($key);

        return is_string($translated) && $translated !== $key ? $translated : $label;
    }
}
