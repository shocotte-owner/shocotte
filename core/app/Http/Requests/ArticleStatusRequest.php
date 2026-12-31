<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Enums\ContentStatus;
use App\Models\Article;
use Illuminate\Validation\Rules\Enum;

/**
 * 記事 status のみ更新の入力検証
 */
class ArticleStatusRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return class-string<Article>
     */
    protected function modelClass(): string
    {
        return Article::class;
    }

    /**
     * @return list<string>
     */
    protected function wireInputKeyOverride(): array
    {
        return ['status'];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', new Enum(ContentStatus::class)],
        ];
    }
}
