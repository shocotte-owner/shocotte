<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Article\Actions\FindPublishedArticleBySlugAction;
use App\Domain\Article\Actions\PaginatePublicArticlesAction;
use App\Domain\Article\Dto\PublicArticleViewer;
use App\Domain\Article\Exceptions\ArticleNotFound;
use App\Http\Resources\ArticleResource;
use App\Http\Resources\ArticleSummaryResource;
use App\Models\Article;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 公開記事の JSON（Next の SSR が読む）
 *
 * 会員限定記事は未ログインでは一覧に含めず、詳細 GET は 404 Not Found（未存在時と同型）
 */
readonly class PublicArticleController
{
    /**
     * 依存注入
     *
     * @param  FindPublishedArticleBySlugAction $findPublishedArticle   公開記事 slug 検索
     * @param  PaginatePublicArticlesAction     $paginatePublicArticles 公開記事一覧
     */
    public function __construct(
        private FindPublishedArticleBySlugAction $findPublishedArticle,
        private PaginatePublicArticlesAction $paginatePublicArticles,
    ) {}

    /**
     * 公開記事の一覧（公開済みのみ・新しい順）
     *
     * @param  Request $request HTTP リクエスト
     */
    public function index(Request $request): JsonResponse
    {
        $articles = $this->paginatePublicArticles->execute(
            new PublicArticleViewer($request->user() !== null),
        );

        $articles->through(fn (Article $article) => ArticleSummaryResource::make($article)->resolve());

        return ApiCase::json($articles);
    }

    /**
     * 公開記事の詳細。閲覧不可は未存在と同型の 404
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $slug    URL スラッグ
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        try {
            $article = $this->findPublishedArticle->execute(
                $slug,
                new PublicArticleViewer($request->user() !== null),
            );
        } catch (ArticleNotFound) {
            return response()->json(['message' => __('public.errors.article_not_found')], 404);
        }

        return response()->json(ArticleResource::make($article)->resolve());
    }
}
