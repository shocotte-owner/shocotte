<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\FormBuilder\Enums\FormPartType;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\PublicSite\ValueObjects\TopArticlesLimit;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Media;
use App\Models\Page;
use App\Rules\TranslatableOptions;
use App\Rules\TranslatableText;
use App\Support\ContentHtmlLimits;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Validator;

/**
 * 固定ページの作成・更新の入力検証
 */
class PageRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return class-string<Page>
     */
    protected function modelClass(): string
    {
        return Page::class;
    }

    /**
     * 検証規則（トップレベルは変換後の snake、form_parts 内は Wire の camel）
     *
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @return array<string, mixed>
     */
    public function rules(TranslatableContentService $translatableContent): array
    {
        $pageType = $this->input('page_type');
        $pageTypeValue = is_string($pageType) ? $pageType : null;
        $partTypes = array_map(static fn (FormPartType $t): string => $t->value, FormPartType::cases());

        return [
            'title' => ['required', new TranslatableText($translatableContent, required: true, max: 255)],
            'eyebrow' => ['nullable', new TranslatableText($translatableContent, max: 100)],
            'lead' => ['nullable', new TranslatableText($translatableContent, max: 500)],
            'hero_media_id' => ['nullable', 'integer', 'exists:media,id'],
            'cta_label' => ['nullable', new TranslatableText($translatableContent, max: 100)],
            'cta_href' => ['nullable', 'string', 'max:2048'],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash'],
            'body' => ['nullable', new TranslatableText($translatableContent, max: ContentHtmlLimits::BODY_MAX)],
            'meta_title' => ['nullable', new TranslatableText($translatableContent, max: 255)],
            'meta_description' => ['nullable', new TranslatableText($translatableContent, max: 500)],
            'page_type' => ['required', 'in:normal,articles,form'],
            'filter_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'filter_tag_id' => ['nullable', 'integer', 'exists:tags,id'],
            'articles_per_page' => [
                'nullable',
                'integer',
                'min:'.TopArticlesLimit::MIN,
                'max:'.TopArticlesLimit::MAX,
            ],
            'status' => ['required', new Enum(ContentStatus::class)],
            'visibility' => ['required', new Enum(Visibility::class)],
            'published_at' => ['nullable', 'date'],
            'updated_at' => $this->isMethod('POST')
                ? ['prohibited']
                : ['required', 'date'],
            'form_parts' => match ($pageTypeValue) {
                'form' => ['required', 'array', 'min:1', 'max:'.ContentHtmlLimits::FORM_PARTS_MAX],
                default => ['nullable', 'array', 'max:'.ContentHtmlLimits::FORM_PARTS_MAX],
            },
            'form_parts.*.fieldKey' => ['required', 'string', 'max:255', 'regex:/^[a-zA-Z][a-zA-Z0-9_]*$/'],
            'form_parts.*.partType' => ['required', 'string', Rule::in($partTypes)],
            'form_parts.*.label' => ['required', new TranslatableText($translatableContent, required: true, max: 255)],
            'form_parts.*.required' => ['required', 'boolean'],
            'form_parts.*.options' => ['nullable', new TranslatableOptions($translatableContent)],
            'form_parts.*.validationRegex' => ['nullable', 'string', 'max:255'],
            'form_parts.*.birthdate' => ['nullable', 'boolean'],
            'success_message' => ['nullable', new TranslatableText($translatableContent, max: 500)],
            'form_send_confirmation_email' => ['nullable', 'boolean'],
            'form_confirmation_email_field_key' => ['nullable', 'string', 'max:255', 'regex:/^[a-zA-Z][a-zA-Z0-9_]*$/'],
            'form_confirmation_email_footer' => ['nullable', new TranslatableText($translatableContent, max: 5000)],
        ];
    }

    /**
     * input_regex は validationRegex 必須、radio/checkbox は options 必須
     *
     * @param  Validator $validator バリデータ.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $this->validateHeroMediaIsImage($validator);
            $this->validateFormPartsConfiguration($validator);
        });
    }

    /**
     * heroMediaId が画像 MIME か検証する
     *
     * @param Validator $validator バリデータ
     */
    private function validateHeroMediaIsImage(Validator $validator): void
    {
        $mediaId = $this->input('hero_media_id');
        if (! is_numeric($mediaId)) {
            return;
        }

        $media = Media::query()->find((int) $mediaId);
        if ($media === null) {
            return;
        }

        if (! str_starts_with(strtolower((string) $media->mime_type), 'image/')) {
            $validator->errors()->add('heroMediaId', __('admin.pages.hero_media_must_be_image'));
        }
    }

    /**
     * form_parts の種別別必須を検証する
     *
     * @param Validator $validator バリデータ
     */
    private function validateFormPartsConfiguration(Validator $validator): void
    {
        $parts = $this->input('form_parts');
        if (! is_array($parts)) {
            return;
        }

        foreach ($parts as $index => $part) {
            if (! is_array($part)) {
                continue;
            }

            $error = $this->formPartConfigurationError($part, $index);
            if ($error === null) {
                continue;
            }

            $validator->errors()->add($error['key'], $error['message']);
        }
    }

    /**
     * パーツ種別ごとの追加エラー（なければ null）
     *
     * @param  array<string, mixed> $part  Wire パーツ
     * @param  integer|string       $index パーツインデックス
     * @return array{key: string, message: string}|null
     */
    private function formPartConfigurationError(array $part, int|string $index): ?array
    {
        $partType = $part['partType'] ?? '';
        $partTypeValue = is_string($partType) ? $partType : '';
        $options = $part['options'] ?? null;
        $regex = trim((string) ($part['validationRegex'] ?? ''));

        return match ($partTypeValue) {
            FormPartType::InputRegex->value => $regex === ''
                ? [
                    'key' => "formParts.{$index}.validationRegex",
                    'message' => __('admin.pages.validation_regex_required'),
                ]
                : null,
            FormPartType::Radio->value, FormPartType::Checkbox->value => ! self::optionsHaveContent($options)
                ? [
                    'key' => "formParts.{$index}.options",
                    'message' => __('admin.pages.options_required'),
                ]
                : null,
            default => null,
        };
    }

    /**
     * 選択肢 Wire に 1 件以上の文字列があるか
     *
     * @param mixed $options Wire 選択肢
     */
    private function optionsHaveContent(mixed $options): bool
    {
        if (! is_array($options)) {
            return false;
        }

        if (array_is_list($options)) {
            return $options !== [];
        }

        foreach ($options as $list) {
            if (is_array($list) && $list !== []) {
                return true;
            }
        }

        return false;
    }
}
