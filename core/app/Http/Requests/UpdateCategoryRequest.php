<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Category;
use App\Rules\TranslatableText;
use Illuminate\Validation\Rule;

/**
 * カテゴリ更新の入力検証
 */
class UpdateCategoryRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return class-string<Category>
     */
    protected function modelClass(): string
    {
        return Category::class;
    }

    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @return array<string, mixed>
     */
    public function rules(TranslatableContentService $translatableContent): array
    {
        $category = $this->route('category');
        $categoryId = $category instanceof Category ? $category->id : null;

        return [
            'name' => ['required', new TranslatableText($translatableContent, required: true, max: 100)],
            'slug' => ['required', 'string', 'max:100', 'alpha_dash', Rule::unique('categories', 'slug')->ignore($categoryId)],
        ];
    }
}
