<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Tag;
use App\Rules\TranslatableText;
use Illuminate\Validation\Rule;

/**
 * タグ更新の入力検証
 */
class UpdateTagRequest extends ApiFormRequest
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
        $tag = $this->route('tag');
        $tagId = $tag instanceof Tag ? $tag->id : null;

        return [
            'name' => ['required', new TranslatableText($translatableContent, required: true, max: 100)],
            'slug' => ['required', 'string', 'max:100', 'alpha_dash', Rule::unique('tags', 'slug')->ignore($tagId)],
        ];
    }
}
