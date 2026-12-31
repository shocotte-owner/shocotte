<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Page;
use App\Rules\TranslatableText;
use App\Support\ContentHtmlLimits;

/**
 * 404 専用ページ保存の入力検証（title / body のみ）
 */
class NotFoundPageUpdateRequest extends ApiFormRequest
{
    /**
     * 認証済みなら許可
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
     * 検証規則
     *
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @return array<string, mixed>
     */
    public function rules(TranslatableContentService $translatableContent): array
    {
        return [
            'title' => ['required', new TranslatableText($translatableContent, required: true, max: 255)],
            'body' => ['nullable', new TranslatableText($translatableContent, max: ContentHtmlLimits::BODY_MAX)],
        ];
    }
}
