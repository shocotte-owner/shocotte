<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Page\Actions\FindPublishedNormalPageBySlugAction;
use App\Domain\Page\Dto\PublicPageViewer;
use App\Domain\Page\Exceptions\PageNotFound;
use App\Http\Resources\PublicPageResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 公開固定ページ（page_type=normal）の JSON
 */
readonly class PublicPageController
{
    /**
     * 依存注入
     *
     * @param FindPublishedNormalPageBySlugAction $findPublishedNormalPage 公開ページ取得
     * @param ResolveVisitorLocaleAction          $resolveVisitorLocale    訪問者 locale
     */
    public function __construct(
        private FindPublishedNormalPageBySlugAction $findPublishedNormalPage,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 1 件取得。閲覧不可は未存在と同型の 404
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $slug    URL スラッグ
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        try {
            $page = $this->findPublishedNormalPage->execute(
                $slug,
                new PublicPageViewer(
                    $request->user() !== null,
                    $this->resolveVisitorLocale->execute($request),
                ),
            );
        } catch (PageNotFound) {
            return response()->json(['message' => __('public.errors.page_not_found')], 404);
        }

        return response()->json(PublicPageResource::make($page)->resolve());
    }
}
