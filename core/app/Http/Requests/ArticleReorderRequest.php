<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Article;

/**
 * 記事表示順の一括保存
 */
final class ArticleReorderRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /** @return class-string<Article> */
    protected function modelClass(): string
    {
        return Article::class;
    }

    /** @return list<string> */
    protected function wireInputKeyOverride(): array
    {
        return ['ordered_ids', 'revision'];
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'ordered_ids' => ['present', 'array'],
            'ordered_ids.*' => ['integer', 'distinct', 'min:1'],
            'revision' => ['required', 'string', 'size:64'],
        ];
    }
}
