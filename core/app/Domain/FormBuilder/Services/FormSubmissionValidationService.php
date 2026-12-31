<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\FormPartDefinition;
use App\Domain\FormBuilder\Dto\ValidatedFormSubmission;
use App\Domain\FormBuilder\Enums\FormPartType;
use App\Domain\FormBuilder\Exceptions\InvalidFormSubmission;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;
use App\Models\Page;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Validator as LaravelValidator;

/**
 * 公開フォーム送信値をフォーム定義に基づいて検証する
 */
final class FormSubmissionValidationService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param TranslatableOptionsService $optionsTranslatable 選択肢 Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
        private TranslatableOptionsService $optionsTranslatable,
    ) {}

    /**
     * 送信値を検証して定義済み項目だけを返す
     *
     * @param  Page                 $form          フォーム固定ページ
     * @param  array<string, mixed> $payload       HTTP送信値
     * @param  string               $visitorLocale 訪問者 locale
     *
     * @throws InvalidFormSubmission 送信値がフォーム定義に適合しない場合.
     */
    public function validate(
        Page $form,
        array $payload,
        string $visitorLocale,
    ): ValidatedFormSubmission {
        $parts = FormPartsNormalizer::normalize(
            $form->form_parts,
            $visitorLocale,
            $this->translatableContent,
            $this->optionsTranslatable,
        );
        $validator = Validator::make(
            $payload,
            FormValidationRuleBuilder::build($parts),
            [],
            $this->attributeLabels($parts),
        );

        $validator->after(
            function (LaravelValidator $validator) use ($parts, $payload): void {
                $this->applyAfterValidation($validator, $parts, $payload);
            },
        );

        if ($validator->fails()) {
            /** @var array<string, list<string>> $errors */
            $errors = $validator->errors()->messages();

            throw new InvalidFormSubmission($errors);
        }

        /** @var array<string, mixed> $validated */
        $validated = $validator->validated();

        return new ValidatedFormSubmission(
            $validated,
            FormSubmissionLabelBuilder::build($parts, $validated),
        );
    }

    /**
     * バリデーション属性名（fieldKey → 表示ラベル）を組み立てる
     *
     * @param  list<FormPartDefinition> $parts フォーム定義
     * @return array<string, string>
     */
    private function attributeLabels(array $parts): array
    {
        $attributes = [];
        foreach ($parts as $part) {
            $attributes[$part->fieldKey] = $part->label;
        }

        return $attributes;
    }

    /**
     * Laravel after フックで追加検証する
     *
     * @param  LaravelValidator         $validator バリデータ
     * @param  list<FormPartDefinition> $parts     フォーム定義
     * @param  array<string, mixed>     $payload   HTTP送信値
     */
    private function applyAfterValidation(
        LaravelValidator $validator,
        array $parts,
        array $payload,
    ): void {
        if ($parts === []) {
            $validator->errors()->add(
                'form',
                __('public.errors.form_has_no_fields'),
            );

            return;
        }

        $this->rejectFutureBirthdates($validator, $parts, $payload);
    }

    /**
     * 生年月日パーツの未来日を拒否する
     *
     * @param  LaravelValidator         $validator バリデータ
     * @param  list<FormPartDefinition> $parts     フォーム定義
     * @param  array<string, mixed>     $payload   HTTP送信値
     */
    private function rejectFutureBirthdates(
        LaravelValidator $validator,
        array $parts,
        array $payload,
    ): void {
        $today = now()->format('Y-m-d');

        foreach ($parts as $part) {
            if ($part->partType !== FormPartType::Datepicker || ! $part->birthdate) {
                continue;
            }

            $value = $payload[$part->fieldKey] ?? null;
            if (is_string($value) && $value !== '' && $value > $today) {
                $validator->errors()->add(
                    $part->fieldKey,
                    __('public.errors.future_date_not_allowed'),
                );
            }
        }
    }
}
