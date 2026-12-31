<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Tag;
use App\Rules\TranslatableText;

/**
 * タグ作成の入力検証
 */
class TagRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return class-string<Tag>
     */
    protected function modelClass(): string
    {
        return Tag::class;
    }

    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @return array<string, mixed>
     */
    public function rules(TranslatableContentService $translatableContent): array
    {
        return [
            'name' => ['required', new TranslatableText($translatableContent, required: true, max: 100)],
            'slug' => ['nullable', 'string', 'max:100', 'alpha_dash'],
        ];
    }
}
