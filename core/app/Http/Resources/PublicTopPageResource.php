<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\PublicSite\Dto\TopPageContent;
use App\Domain\PublicSite\Dto\TopSection;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Enums\TopSectionType;
use Illuminate\Http\Request;

/**
 * TOP ページ解決 API の JSON 出力
 */
class PublicTopPageResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var TopPageContent $content */
        $content = $this->resource;
        $articlesPayload = $this->articlesPayload($content);

        $data = [
            'site_name' => $content->siteName,
        ];

        if ($content->siteDescription !== null) {
            $data['site_description'] = $content->siteDescription;
        }

        if ($content->mode === TopPageMode::Sections) {
            if ($content->metaTitle !== null) {
                $data['meta_title'] = $content->metaTitle;
            }

            if ($content->metaDescription !== null) {
                $data['meta_description'] = $content->metaDescription;
            }
        }

        if ($content->page !== null) {
            $data['page'] = PublicPageResource::make($content->page)->resolve();
        }

        if ($articlesPayload !== null) {
            $data['articles'] = $articlesPayload;
        }

        return [
            'mode' => $content->mode->value,
            'data' => $data,
            'sections' => array_map(
                fn (TopSection $section): array => $this->sectionToArray($section, $articlesPayload),
                $content->sections,
            ),
        ];
    }

    /**
     * 記事一覧 JSON を組み立てる
     *
     * @param  TopPageContent $content TOP 解決結果
     * @return array<string, mixed>|null
     */
    private function articlesPayload(TopPageContent $content): ?array
    {
        if ($content->articles === null) {
            return null;
        }

        return array_replace(
            $content->articles->pagination,
            [
                'data' => ArticleSummaryResource::collection($content->articles->items)->resolve(),
            ],
        );
    }

    /**
     * セクション 1 件の Wire 配列
     *
     * @param  TopSection                $section         セクション
     * @param  array<string, mixed>|null $articlesPayload 記事一覧 JSON
     * @return array<string, mixed>
     */
    private function sectionToArray(TopSection $section, ?array $articlesPayload): array
    {
        $base = [
            'id' => $section->id,
            'type' => $section->type->value,
        ];

        return match ($section->type) {
            TopSectionType::Html => [
                ...$base,
                'body_html' => $section->bodyHtml,
            ],
            TopSectionType::Articles => [
                ...$base,
                'articles' => $articlesPayload ?? [
                    'data' => [],
                    'currentPage' => 1,
                    'lastPage' => 1,
                    'total' => 0,
                    'links' => [],
                ],
            ],
        };
    }
}
