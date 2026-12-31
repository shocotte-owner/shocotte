<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\PublicSite\Actions\ResolveTopPageAction;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Http\Resources\PublicTopPageResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * TOP ページ解決 API
 */
final readonly class PublicTopController
{
    /**
     * @param ResolveTopPageAction       $resolveTopPage       TOPページ解決
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ResolveTopPageAction $resolveTopPage,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 表示モードと TOP セクション列を返す
     *
     * @param Request $request HTTPリクエスト
     */
    public function show(Request $request): JsonResponse
    {
        return response()->json(
            PublicTopPageResource::make(
                $this->resolveTopPage->execute(
                    new PublicSiteViewer(
                        $request->user() !== null,
                        $this->resolveVisitorLocale->execute($request),
                    ),
                ),
            )->resolve(),
        );
    }
}
