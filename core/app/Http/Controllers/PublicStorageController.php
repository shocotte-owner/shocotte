<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Domain\Media\Policies\PublicMediaAccessPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * public disk 上のメディアを Range 対応で配信する（動画シーク用）
 *
 * 公開済みかつ閲覧者に見える運用 HTML 参照がある場合のみ配信する
 */
readonly class PublicStorageController
{
    /**
     * @param PublicMediaAccessPolicy $accessPolicy メディア配信可否
     */
    public function __construct(
        private PublicMediaAccessPolicy $accessPolicy,
    ) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @param  string  $path    Public disk 相対パス（例: media/foo.mp4）
     */
    public function show(Request $request, string $path): BinaryFileResponse
    {
        $normalized = str_replace('\\', '/', $path);
        if ($normalized === '' || str_contains($normalized, '..')) {
            throw new NotFoundHttpException;
        }

        if (! $this->accessPolicy->canServe($request, $normalized)) {
            throw new NotFoundHttpException;
        }

        $diskRoot = realpath(Storage::disk('public')->path(''));
        if ($diskRoot === false) {
            throw new NotFoundHttpException;
        }

        $fullPath = realpath(Storage::disk('public')->path($normalized));
        if ($fullPath === false || ! is_file($fullPath) || ! str_starts_with($fullPath, $diskRoot.DIRECTORY_SEPARATOR)) {
            throw new NotFoundHttpException;
        }

        return response()->file($fullPath);
    }
}
