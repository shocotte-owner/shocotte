<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Support\AdminBasePath;
use Illuminate\Http\JsonResponse;

/**
 * 管理画面 URL の第1セグメントを返す
 *
 * Next 側が `/{path}/...` を組み立て・検証するために使う。既定は `admin`
 */
readonly class AdminBasePathController
{
    /**
     * @param AdminBasePath $basePath 管理ベースパス
     */
    public function __construct(private AdminBasePath $basePath) {}

    /**
     * 現在有効な管理ベースパスを返す（不正値時は既定の `admin`）
     */
    public function show(): JsonResponse
    {
        return response()->json([
            'path' => $this->basePath->path(),
        ]);
    }
}
