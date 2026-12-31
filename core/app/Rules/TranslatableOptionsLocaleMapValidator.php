<?php

declare(strict_types=1);

namespace App\Rules;

use App\Support\AdminLocale;
use Closure;

/**
 * translatable 選択肢の locale マップ検証ヘルパ
 */
final class TranslatableOptionsLocaleMapValidator
{
    /**
     * locale マップの選択肢を検証する
     *
     * @param string               $attribute      属性名
     * @param array<string, mixed> $value          入力値
     * @param list<string>         $allowedLocales 許可 locale
     * @param boolean              $required       必須か
     * @param Closure              $fail           失敗コールバック
     */
    public static function validate(
        string $attribute,
        array $value,
        array $allowedLocales,
        bool $required,
        Closure $fail,
    ): void {
        if ($value === [] && $required) {
            $fail(__('validation.required', ['attribute' => $attribute]));

            return;
        }

        $hasContent = false;
        foreach ($value as $locale => $options) {
            if (! self::validateLocaleEntry($attribute, $locale, $options, $allowedLocales, $fail)) {
                return;
            }

            if (is_array($options) && $options !== []) {
                $hasContent = true;
            }
        }

        if ($required && ! $hasContent) {
            $fail(__('validation.required', ['attribute' => $attribute]));
        }
    }

    /**
     * locale 1 件の選択肢を検証する
     *
     * @param string       $attribute      属性名
     * @param mixed        $locale         Locale キー
     * @param mixed        $options        選択肢配列
     * @param list<string> $allowedLocales 許可 locale
     * @param Closure      $fail           失敗コールバック
     */
    private static function validateLocaleEntry(
        string $attribute,
        mixed $locale,
        mixed $options,
        array $allowedLocales,
        Closure $fail,
    ): bool {
        if (! is_string($locale) || ! AdminLocale::isValidLocaleTag($locale)) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return false;
        }

        if (! in_array($locale, $allowedLocales, true)) {
            $fail(__('validation.string', ['attribute' => $attribute.'.'.$locale]));

            return false;
        }

        if (! is_array($options)) {
            $fail(__('validation.array', ['attribute' => $attribute.'.'.$locale]));

            return false;
        }

        return self::validateOptionStrings($attribute.'.'.$locale, $options, $fail);
    }

    /**
     * 選択肢文字列を検証する
     *
     * @param string            $attributePrefix 属性名プレフィックス
     * @param array<int, mixed> $options         選択肢配列
     * @param Closure           $fail            失敗コールバック
     */
    public static function validateOptionStrings(
        string $attributePrefix,
        array $options,
        Closure $fail,
    ): bool {
        foreach ($options as $index => $option) {
            if (! is_string($option)) {
                $fail(__('validation.string', ['attribute' => $attributePrefix.'.'.$index]));

                return false;
            }

            if (strlen($option) > 255) {
                $fail(__('validation.max.string', [
                    'attribute' => $attributePrefix.'.'.$index,
                    'max' => 255,
                ]));

                return false;
            }
        }

        return true;
    }
}
