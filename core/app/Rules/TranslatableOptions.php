<?php

declare(strict_types=1);

namespace App\Rules;

use App\Domain\Locale\Services\TranslatableContentService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * translatable 選択肢（list または locale マップ）の検証
 */
final readonly class TranslatableOptions implements ValidationRule
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param boolean                    $required            必須か
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
        private bool $required = false,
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
        if ($value === null) {
            if ($this->required) {
                $fail(__('validation.required', ['attribute' => $attribute]));
            }

            return;
        }

        if (is_array($value) && array_is_list($value)) {
            TranslatableOptionsLocaleMapValidator::validateOptionStrings(
                $attribute,
                $value,
                $fail,
            );

            return;
        }

        if (! is_array($value)) {
            $fail(__('validation.array', ['attribute' => $attribute]));

            return;
        }

        TranslatableOptionsLocaleMapValidator::validate(
            $attribute,
            $value,
            $this->translatableContent->allowedWireLocales(),
            $this->required,
            $fail,
        );
    }
}
