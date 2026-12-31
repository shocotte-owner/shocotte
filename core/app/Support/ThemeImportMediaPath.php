<?php

declare(strict_types=1);

namespace App\Support;

use finfo;
use Illuminate\Http\UploadedFile;
use InvalidArgumentException;

/**
 * テーマ取込 media のパス検証（theme.import.meta.json の media）
 *
 * 部品の media/ は取込材料。公開 URL は CMS Media（/storage/...）
 */
final class ThemeImportMediaPath
{
    /**
     * 許可拡張子（小文字）。web `THEME_IMPORT_MEDIA_EXTENSIONS` と同じ一覧に保つ
     *
     * @var list<string>
     */
    public const array ALLOWED_EXTENSIONS = [
        'png',
        'jpg',
        'jpeg',
        'webp',
        'gif',
        'svg',
        'ico',
        'woff',
        'woff2',
        'ttf',
        'otf',
    ];

    /**
     * 拡張子ごとの許可 MIME（Symfony / finfo のゆれを含む）
     *
     * @var array<string, list<string>>
     */
    private const array MIMES_BY_EXTENSION = [
        'png' => ['image/png'],
        'jpg' => ['image/jpeg'],
        'jpeg' => ['image/jpeg'],
        'webp' => ['image/webp'],
        'gif' => ['image/gif'],
        'svg' => ['image/svg+xml', 'text/xml', 'application/xml', 'text/plain'],
        'ico' => ['image/x-icon', 'image/vnd.microsoft.icon', 'image/ico'],
        'woff' => ['font/woff', 'application/font-woff'],
        'woff2' => ['font/woff2', 'application/font-woff2'],
        'ttf' => ['font/ttf', 'application/x-font-ttf', 'font/sfnt'],
        'otf' => ['font/otf', 'application/x-font-otf', 'font/sfnt'],
    ];

    private const string BASENAME_PATTERN = '#^media/[A-Za-z0-9._-]+$#';

    /**
     * parts 相対パスとして合法か（例: media/hero.png）
     *
     * @param  string $path 候補
     */
    public static function isValidRelativePath(string $path): bool
    {
        if (preg_match(self::BASENAME_PATTERN, $path) !== 1) {
            return false;
        }

        $extension = self::extensionOf($path);

        return $extension !== null && self::isAllowedExtension($extension);
    }

    /**
     * 許可拡張子か
     *
     * @param  string $extension 拡張子（大文字小文字可）
     */
    public static function isAllowedExtension(string $extension): bool
    {
        return in_array(strtolower($extension), self::ALLOWED_EXTENSIONS, true);
    }

    /**
     * 相対パスの拡張子（小文字）。無ければ null
     *
     * @param  string $path 候補
     */
    public static function extensionOf(string $path): ?string
    {
        $base = basename(str_replace('\\', '/', $path));
        $dot = strrpos($base, '.');
        if ($dot === false || $dot === 0 || $dot === strlen($base) - 1) {
            return null;
        }

        return strtolower(substr($base, $dot + 1));
    }

    /**
     * 旧公開 URL（/themes/{slug}/media/...）。アーカイブ互換の置換用
     *
     * @param  string $slug              テーマ識別子
     * @param  string $mediaRelativePath Parts 相対パス（例: media/foo.png）
     */
    public static function publicUrl(string $slug, string $mediaRelativePath): string
    {
        return '/themes/'.$slug.'/'.$mediaRelativePath;
    }

    /**
     * アップロード実体の MIME が拡張子と整合するか
     *
     * @param  UploadedFile $file         アップロード
     * @param  string       $relativePath Parts 相対パス
     * @return list<string> エラー（空なら OK）
     */
    public static function validateUploadedFile(UploadedFile $file, string $relativePath): array
    {
        if (! self::isValidRelativePath($relativePath)) {
            return [
                sprintf(
                    'Invalid theme media path "%s" (use media/file-name with an allowed image or font extension).',
                    $relativePath,
                ),
            ];
        }

        $extension = self::extensionOf($relativePath);
        if ($extension === null) {
            return [
                sprintf('Invalid theme media path "%s".', $relativePath),
            ];
        }

        $allowedMimes = self::MIMES_BY_EXTENSION[$extension] ?? [];
        $mime = self::detectContentMime($file);

        if ($mime === '' || ! in_array($mime, $allowedMimes, true)) {
            return [
                sprintf(
                    'Theme media file "%s" has disallowed MIME type "%s".',
                    $relativePath,
                    $mime !== '' ? $mime : '(empty)',
                ),
            ];
        }

        if ($extension === 'svg') {
            return self::validateSvgUploadContent($file, $relativePath);
        }

        return [];
    }

    /**
     * SVG 本文に script 等が無いか確認する
     *
     * @param  UploadedFile $file         アップロード
     * @param  string       $relativePath Parts 相対パス
     * @return list<string>
     */
    private static function validateSvgUploadContent(UploadedFile $file, string $relativePath): array
    {
        $path = $file->getRealPath();
        if (! is_string($path) || $path === '' || ! is_file($path)) {
            return [
                sprintf('Theme media file "%s" could not be read.', $relativePath),
            ];
        }

        $content = (string) file_get_contents($path);
        if (self::svgContainsScript($content)) {
            return [
                sprintf(
                    'Theme media file "%s" must not contain script, javascript: URIs, or inline event handlers.',
                    $relativePath,
                ),
            ];
        }

        return [];
    }

    /**
     * SVG 本文に危険な script 系があるか
     *
     * @param  string $content SVG 文字列
     */
    public static function svgContainsScript(string $content): bool
    {
        if (preg_match('/<script[\s>]/i', $content) === 1) {
            return true;
        }

        if (preg_match('/\bjavascript\s*:/i', $content) === 1) {
            return true;
        }

        return preg_match('/\son[a-z]+\s*=/i', $content) === 1;
    }

    /**
     * アップロード実体の MIME（拡張子推測ではなく内容）
     *
     * @param  UploadedFile $file アップロード
     */
    private static function detectContentMime(UploadedFile $file): string
    {
        $path = $file->getRealPath();
        if (! is_string($path) || $path === '' || ! is_file($path)) {
            return '';
        }

        $detected = (new finfo(FILEINFO_MIME_TYPE))->file($path);

        return is_string($detected) ? strtolower(trim($detected)) : '';
    }

    /**
     * JSON の media 配列を検証して正規化する
     *
     * @param  mixed $value JSON 値
     * @return list<string>
     *
     * @throws InvalidArgumentException 形状不正.
     */
    public static function normalizeList(mixed $value): array
    {
        if ($value === null) {
            return [];
        }

        if (! is_array($value)) {
            throw new InvalidArgumentException(
                ThemeImportManifest::FILE_NAME.': "media" must be an array of strings',
            );
        }

        $normalized = [];
        $seen = [];

        foreach ($value as $entry) {
            if (! is_string($entry) || trim($entry) === '') {
                throw new InvalidArgumentException(
                    ThemeImportManifest::FILE_NAME.': "media" entries must be non-empty strings',
                );
            }

            $path = str_replace('\\', '/', trim($entry));
            if (! self::isValidRelativePath($path)) {
                throw new InvalidArgumentException(
                    ThemeImportManifest::FILE_NAME.': invalid media path "'.$entry.'" (use media/file-name with an allowed image or font extension; no media subfolders)',
                );
            }

            if (isset($seen[$path])) {
                throw new InvalidArgumentException(
                    ThemeImportManifest::FILE_NAME.': duplicate media path "'.$path.'"',
                );
            }

            $seen[$path] = true;
            $normalized[] = $path;
        }

        return $normalized;
    }
}
