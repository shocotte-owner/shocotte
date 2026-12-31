<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\PublicSite\Actions\ListPublicSitemapUrlsAction;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;

/** 公開 sitemap 用 URL 一覧 */
readonly class PublicSitemapController
{
    /**
     * 依存注入
     *
     * @param ListPublicSitemapUrlsAction $listPublicSitemapUrls Sitemap 用 slug 一覧.
     */
    public function __construct(private ListPublicSitemapUrlsAction $listPublicSitemapUrls) {}

    /**
     * 公開コンテンツ slug 一覧
     */
    public function index(): JsonResponse
    {
        return ApiCase::json($this->listPublicSitemapUrls->execute());
    }
}
