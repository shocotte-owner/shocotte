<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\UploadedFile;

/**
 * 管理テーマ選択用 TOP キャプチャ（テーマディレクトリ直下の固定ファイル名）
 */
final class ThemePreviewTop
{
    /**
     * 優先順（先にあるものを採用）
     *
     * @var list<string>
     */
    public const array CANDIDATE_FILE_NAMES = [
        'preview-top.webp',
        'preview-top.png',
        'preview-top.jpg',
    ];

    /**
     * 取込／選択で受理するファイル名か
     *
     * @param  string $fileName ベース名
     */
    public static function isCandidateFileName(string $fileName): bool
    {
        return in_array($fileName, self::CANDIDATE_FILE_NAMES, true);
    }

    /**
     * テーマディレクトリ内のキャプチャ絶対パスを返す
     *
     * @param  string $themeDir テーマディレクトリ
     */
    public static function resolveAbsolutePath(string $themeDir): ?string
    {
        foreach (self::CANDIDATE_FILE_NAMES as $fileName) {
            $path = $themeDir.DIRECTORY_SEPARATOR.$fileName;
            if (is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    /**
     * 管理 API の相対 URL（同一オリジンの img 用）
     *
     * @param  string $slug テーマ識別子
     */
    public static function adminApiPath(string $slug): string
    {
        return '/api/admin/settings/registered-themes/'.$slug.'/preview-top';
    }

    /**
     * ファイル拡張子から Content-Type を決める
     *
     * @param  string $path 絶対パス
     */
    public static function mimeTypeForPath(string $path): string
    {
        return match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
            'webp' => 'image/webp',
            'png' => 'image/png',
            'jpg', 'jpeg' => 'image/jpeg',
            default => 'application/octet-stream',
        };
    }

    /**
     * アップロード実体の MIME が拡張子と整合するか
     *
     * @param  UploadedFile $file     アップロード
     * @param  string       $fileName 候補ファイル名
     * @return list<string> エラー（空なら OK）
     */
    public static function validateUploadedFile(UploadedFile $file, string $fileName): array
    {
        if (! self::isCandidateFileName($fileName)) {
            return [
                sprintf('Unknown theme preview file "%s".', $fileName),
            ];
        }

        return ThemeImportMediaPath::validateUploadedFile($file, 'media/'.$fileName);
    }
}
