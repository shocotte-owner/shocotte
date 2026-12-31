<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Rules\TranslatableText;
use App\Support\ContentHtmlLimits;
use Illuminate\Validation\Rules\Enum;

/**
 * 記事の作成・更新の入力検証
 *
 * 認可はルートの ability:articles.manage に委ねるため authorize は true
 */
class ArticleRequest extends ApiFormRequest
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
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @return array<string, mixed>
     */
    public function rules(TranslatableContentService $translatableContent): array
    {
        return [
            'title' => ['required', new TranslatableText($translatableContent, required: true, max: 255)],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash'],
            'body' => ['nullable', new TranslatableText($translatableContent, max: ContentHtmlLimits::BODY_MAX)],
            'excerpt' => ['nullable', new TranslatableText($translatableContent, max: 500)],
            'meta_title' => ['nullable', new TranslatableText($translatableContent, max: 255)],
            'meta_description' => ['nullable', new TranslatableText($translatableContent, max: 500)],
            'status' => ['required', new Enum(ContentStatus::class)],
            'visibility' => ['required', new Enum(Visibility::class)],
            'published_at' => ['nullable', 'date'],
            'updated_at' => $this->isMethod('POST')
                ? ['prohibited']
                : ['required', 'date'],
            'category_ids' => ['array', 'max:'.ContentHtmlLimits::CATEGORY_IDS_MAX],
            'category_ids.*' => ['integer'],
            'tag_ids' => ['array', 'max:'.ContentHtmlLimits::TAG_IDS_MAX],
            'tag_ids.*' => ['integer'],
        ];
    }
}
