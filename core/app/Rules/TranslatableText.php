<?php

declare(strict_types=1);

namespace App\Rules;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Support\AdminLocale;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * translatable テキスト（string または locale マップ）の検証
 */
final readonly class TranslatableText implements ValidationRule
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param boolean                    $required            必須か
     * @param integer                    $max                 各 locale 値の最大文字数（0 なら無制限）
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
        private bool $required = false,
        private int $max = 0,
    ) {}

    /**
     * 検証を実行する
     *
     * @param string  $attribute 属性名
     * @param mixed   $value     入力値
     * @param Closure $fail      失敗コールバック
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            if ($this->required) {
                $fail(__('validation.required', ['attribute' => $attribute]));
            }

            return;
        }

        if (is_string($value)) {
            $this->validatePlainString($attribute, $value, $fail);

            return;
        }

        if (! is_array($value)) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return;
        }

        $this->validateLocaleMap(
            $attribute,
            $value,
            $this->translatableContent->allowedWireLocales(),
            $fail,
        );
    }

    /**
     * 単一 string 入力を検証する
     *
     * @param string  $attribute 属性名
     * @param string  $value     入力値
     * @param Closure $fail      失敗コールバック
     */
    private function validatePlainString(string $attribute, string $value, Closure $fail): void
    {
        if ($this->max > 0 && mb_strlen($value) > $this->max) {
            $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));
        }
    }

    /**
     * locale マップ入力を検証する
     *
     * @param string               $attribute      属性名
     * @param array<string, mixed> $value          入力値
     * @param list<string>         $allowedLocales 許可 locale コード
     * @param Closure              $fail           失敗コールバック
     */
    private function validateLocaleMap(
        string $attribute,
        array $value,
        array $allowedLocales,
        Closure $fail,
    ): void {
        if ($value === [] && $this->required) {
            $fail(__('validation.required', ['attribute' => $attribute]));

            return;
        }

        $hasContent = false;
        foreach ($value as $locale => $text) {
            if ($this->rejectInvalidLocaleEntry($attribute, $locale, $text, $allowedLocales, $fail)) {
                return;
            }

            if (is_string($text) && $text !== '') {
                $hasContent = true;
            }
        }

        if ($this->required && ! $hasContent) {
            $fail(__('validation.required', ['attribute' => $attribute]));
        }
    }

    /**
     * locale マップの 1 エントリを検証し、不正なら fail する
     *
     * @param string       $attribute      属性名
     * @param mixed        $locale         Locale キー
     * @param mixed        $text           Locale 値
     * @param list<string> $allowedLocales 許可 locale コード
     * @param Closure      $fail           失敗コールバック
     */
    private function rejectInvalidLocaleEntry(
        string $attribute,
        mixed $locale,
        mixed $text,
        array $allowedLocales,
        Closure $fail,
    ): bool {
        if (! is_string($locale)) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return true;
        }

        if (! AdminLocale::isValidLocaleTag($locale)) {
            $fail(__('validation.string', ['attribute' => $attribute.'.'.$locale]));

            return true;
        }

        if (! in_array($locale, $allowedLocales, true)) {
            $fail(__('validation.string', ['attribute' => $attribute.'.'.$locale]));

            return true;
        }

        if (! is_string($text)) {
            $fail(__('validation.string', ['attribute' => $attribute.'.'.$locale]));

            return true;
        }

        if ($this->max > 0 && mb_strlen($text) > $this->max) {
            $fail(__('validation.max.string', [
                'attribute' => $attribute.'.'.$locale,
                'max' => $this->max,
            ]));

            return true;
        }

        return false;
    }
}
