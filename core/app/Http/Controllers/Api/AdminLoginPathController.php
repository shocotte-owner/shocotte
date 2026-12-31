<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Support\AdminLoginPath;
use Illuminate\Http\JsonResponse;

/**
 * 管理ログインの現在の URL セグメントを返す
 *
 * Next 側の管理ログイン画面が `/admin/{segment}` を判定するために使う。既定は `login`
 */
readonly class AdminLoginPathController
{
    /**
     * @param AdminLoginPath $loginPath 管理ログインパス
     */
    public function __construct(private AdminLoginPath $loginPath) {}

    /**
     * 現在有効なログインセグメントを返す（不正値・失敗時は既定の `login`）。
     */
    public function show(): JsonResponse
    {
        return response()->json([
            'segment' => $this->loginPath->segment(),
        ]);
    }
}
