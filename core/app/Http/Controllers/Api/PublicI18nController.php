<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\LoadPublicI18nAction;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** GET /api/public/i18n — 訪問者 locale メタ */
readonly class PublicI18nController
{
    /**
     * @param LoadPublicI18nAction $loadPublicI18n 公開 i18n 読込
     */
    public function __construct(
        private LoadPublicI18nAction $loadPublicI18n,
    ) {}

    /**
     * 解決済 locale と利用可能 locale 一覧
     *
     * @param Request $request HTTP リクエスト
     */
    public function show(Request $request): JsonResponse
    {
        $result = $this->loadPublicI18n->execute($request);

        return ApiCase::json([
            'locale' => $result->locale,
            'i18nEnabled' => $result->i18nEnabled,
            'primaryLocale' => $result->primaryLocale,
            'fallbackLocale' => $result->fallbackLocale,
            'availableLocales' => $result->availableLocales,
        ]);
    }
}
