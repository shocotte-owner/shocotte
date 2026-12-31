<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\PublicSite\Actions\ResolvePublicContentAction;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Http\Resources\PublicResolvedContentResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 公開 slug の統合解決 API
 */
final readonly class PublicResolveController
{
    /**
     * @param ResolvePublicContentAction $resolvePublicContent 公開slug解決
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ResolvePublicContentAction $resolvePublicContent,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * slug に対応する公開コンテンツを 1 往復で返す
     *
     * @param Request $request HTTPリクエスト
     * @param string  $slug    URLスラッグ
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        $resolved = $this->resolvePublicContent->execute(
            $slug,
            new PublicSiteViewer(
                $request->user() !== null,
                $this->resolveVisitorLocale->execute($request),
            ),
        );

        if ($resolved === null) {
            return response()->json(['message' => __('public.errors.content_not_found')], 404);
        }

        return response()->json(PublicResolvedContentResource::make($resolved)->resolve());
    }
}
