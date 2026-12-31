<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Page\Actions\LoadPublicNotFoundPageAction;
use App\Http\Resources\PublicNotFoundPageResource;
use App\Support\TranslatableAttributeWire;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 公開: 404 専用ページ
 */
readonly class PublicNotFoundPageController
{
    /**
     * @param LoadPublicNotFoundPageAction $loadPublicNotFoundPage 公開読取
     */
    public function __construct(
        private LoadPublicNotFoundPageAction $loadPublicNotFoundPage,
    ) {}

    /**
     * 登録済みなら title / body。未登録は 404
     *
     * @param Request $request HTTP リクエスト
     */
    public function show(Request $request): JsonResponse
    {
        $result = $this->loadPublicNotFoundPage->execute(
            TranslatableAttributeWire::resolveVisitorLocaleFromRequest($request),
        );

        if ($result === null) {
            abort(404);
        }

        return response()->json(
            PublicNotFoundPageResource::make($result)->resolve(),
        );
    }
}
