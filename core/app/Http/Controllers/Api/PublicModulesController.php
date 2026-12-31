<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\PublicSite\Actions\ListEnabledPublicModulesAction;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;

/**
 * 有効モジュール一覧（Web SSR が読む）
 *
 * `modules` 表（installed かつ enabled）× ディスク上のインストール済みモジュールの解決結果を返す
 */
readonly class PublicModulesController
{
    /**
     * @param ListEnabledPublicModulesAction $listModules モジュール一覧
     */
    public function __construct(private ListEnabledPublicModulesAction $listModules) {}

    /**
     * 有効モジュール名の一覧
     */
    public function index(): JsonResponse
    {
        return ApiCase::json([
            'modules' => $this->listModules->execute(),
        ]);
    }
}
