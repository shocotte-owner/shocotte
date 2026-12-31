<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\PublicSite\Dto\ArticlesHubContent;
use App\Domain\PublicSite\Dto\ResolvedPublicContent;
use App\Domain\PublicSite\Enums\PublicContentKind;
use Illuminate\Http\Request;
use LogicException;

/**
 * slug 解決 API の JSON 出力
 */
class PublicResolvedContentResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト.
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ResolvedPublicContent $resolved */
        $resolved = $this->resource;

        $data = match ($resolved->kind) {
            PublicContentKind::Page => PublicPageResource::make(
                $resolved->page ?? throw new LogicException('page content requires page data'),
            )->resolve(),
            PublicContentKind::Form => PublicFormResource::make(
                $resolved->form ?? throw new LogicException('form content requires form result'),
            )->resolve(),
            PublicContentKind::ArticlesHub => $this->articlesHubData(
                $resolved->articlesHub ?? throw new LogicException('articles hub requires content'),
            ),
        };

        $payload = [
            'kind' => $resolved->kind->value,
            'data' => $data,
        ];

        if ($resolved->canonicalPath !== null) {
            $payload['canonical_path'] = $resolved->canonicalPath;
        }

        return $payload;
    }

    /**
     * 記事一覧ハブ payload を組み立てる
     *
     * @param  ArticlesHubContent $hub 記事一覧ハブの解決済み内容.
     * @return array<string, mixed>
     */
    private function articlesHubData(ArticlesHubContent $hub): array
    {
        $articles = array_replace(
            $hub->articles->pagination,
            [
                'data' => ArticleSummaryResource::collection($hub->articles->items)->resolve(),
            ],
        );

        return [
            'title' => $hub->title,
            'slug' => $hub->slug,
            'eyebrow' => $hub->eyebrow,
            'intro_html' => $hub->introHtml,
            'meta_title' => $hub->metaTitle,
            'meta_description' => $hub->metaDescription,
            'articles' => $articles,
        ];
    }
}
