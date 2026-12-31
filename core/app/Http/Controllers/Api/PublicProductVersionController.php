<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Support\ProductVersion;
use Illuminate\Http\JsonResponse;

/**
 * 製品版（管理画面のログアウトカードが読む）
 */
final readonly class PublicProductVersionController
{
    /** 現在の製品版 */
    public function show(): JsonResponse
    {
        return response()->json([
            'version' => ProductVersion::current(),
        ]);
    }
}
