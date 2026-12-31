<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Dto\ArticlesHubContent;
use App\Domain\PublicSite\Dto\ResolvedPublicContent;
use App\Domain\PublicSite\Dto\TopPageContent;
use App\Domain\PublicSite\Enums\PublicContentKind;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Services\PublicContentDataMapper;
use App\Enums\Visibility;
use App\Http\Resources\PublicResolvedContentResource;
use App\Http\Resources\PublicTopPageResource;
use App\Models\Article;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Tests\TestCase;

/**
 * 公開 Resource の非破壊ページネーション整形
 */
final class PublicResourcePaginationTest extends TestCase
{
    use RefreshDatabase;

    /** slug 解決 Resource はDTOの既定値と記事Resource形状を非破壊で返す */
    public function test_resolved_content_resource_does_not_mutate_paginator(): void
    {
        $article = Article::factory()->make([
            'id' => 10,
            'visibility' => Visibility::Public->value,
        ]);
        $page = Page::factory()->make([
            'id' => 20,
            'slug' => 'news',
            'body' => null,
        ]);
        $paginator = $this->paginator($article);
        $itemsBefore = $paginator->getCollection()->all();
        $mapper = $this->app->make(PublicContentDataMapper::class);
        $locale = 'ja';
        $pageData = $mapper->page($page, $locale);
        $content = new ArticlesHubContent(
            title: $pageData->title,
            slug: $page->slug,
            eyebrow: $pageData->extras->eyebrow,
            introHtml: $pageData->body ?? '',
            metaTitle: $pageData->metaTitle,
            metaDescription: $pageData->metaDescription,
            articles: $mapper->articles($paginator, $locale),
        );

        $payload = PublicResolvedContentResource::make(new ResolvedPublicContent(
            kind: PublicContentKind::ArticlesHub,
            page: $pageData,
            articlesHub: $content,
        ))->resolve(Request::create('/api/public/resolve/news'));

        $this->assertSame('', $content->introHtml);
        $this->assertSame($itemsBefore, $paginator->getCollection()->all());
        $this->assertSame(
            ['id', 'title', 'slug', 'excerpt', 'visibility', 'publishedAt', 'categoryLabel', 'tagLabel'],
            array_keys($payload['data']['articles']['data'][0]),
        );
        $this->assertSame(1, $payload['data']['articles']['currentPage']);
        $this->assertArrayNotHasKey('current_page', $payload['data']['articles']);
    }

    /** TOP Resource はPaginatorを変更せず記事Resource配列を組み立てる */
    public function test_top_page_resource_does_not_mutate_paginator(): void
    {
        $article = Article::factory()->make([
            'id' => 11,
            'visibility' => Visibility::Public->value,
        ]);
        $paginator = $this->paginator($article);
        $itemsBefore = $paginator->getCollection()->all();
        $mapper = $this->app->make(PublicContentDataMapper::class);

        $payload = PublicTopPageResource::make(new TopPageContent(
            mode: TopPageMode::Sections,
            siteName: 'Shocotte',
            siteDescription: '',
            articles: $mapper->articles($paginator, 'ja'),
        ))->resolve(Request::create('/api/public/top'));

        $this->assertSame($itemsBefore, $paginator->getCollection()->all());
        $this->assertSame(
            ['id', 'title', 'slug', 'excerpt', 'visibility', 'publishedAt', 'categoryLabel', 'tagLabel'],
            array_keys($payload['data']['articles']['data'][0]),
        );
        $this->assertSame(1, $payload['data']['articles']['currentPage']);
        $this->assertArrayNotHasKey('current_page', $payload['data']['articles']);
        $this->assertSame([], $payload['sections']);
    }

    /**
     * @param  Article $article 記事.
     * @return LengthAwarePaginator<int, Article>
     */
    private function paginator(Article $article): LengthAwarePaginator
    {
        /** @var Collection<int, Article> $items */
        $items = collect([$article]);

        return new LengthAwarePaginator(
            $items,
            1,
            15,
            1,
            ['path' => '/api/articles'],
        );
    }
}
