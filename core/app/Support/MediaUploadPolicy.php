<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\UploadedFile;

/** メディア upload の許可 MIME とサイズ上限（config / .env から読む） */
final class MediaUploadPolicy
{
    /**
     * 許可 MIME 一覧
     *
     * @return list<string>
     */
    public static function allowedMimes(): array
    {
        $override = config('shocotte.media.allowed_mimes', []);
        if (is_array($override) && $override !== []) {
            return array_values(array_map(static fn (mixed $mime): string => (string) $mime, $override));
        }

        return array_keys(self::limits());
    }

    /**
     * MIME 別サイズ上限（KB）
     *
     * @return array<string, int>
     */
    public static function limits(): array
    {
        $raw = config('shocotte.media.limits', []);
        if (! is_array($raw)) {
            return [];
        }

        $out = [];
        foreach ($raw as $mime => $maxKb) {
            if (! is_string($mime) || ! is_numeric($maxKb)) {
                continue;
            }
            $kb = (int) $maxKb;
            if ($kb > 0) {
                $out[$mime] = $kb;
            }
        }

        return $out;
    }

    /**
     * 許可 MIME に対する上限 KB。未許可なら null
     *
     * @param  string $mime MIME タイプ.
     */
    public static function maxKbForMime(string $mime): ?int
    {
        $normalized = strtolower(trim($mime));

        return self::limits()[$normalized] ?? null;
    }

    /** Laravel mimetypes ルール用文字列 */
    public static function mimesValidationRule(): string
    {
        return 'mimetypes:'.implode(',', self::allowedMimes());
    }

    /**
     * upload-policy API 応答
     *
     * @return array{allowedMimes: list<string>, maxKbByMime: array<string, int>}
     */
    public static function wirePayload(): array
    {
        $allowed = self::allowedMimes();
        $limits = self::limits();
        $maxKbByMime = [];
        foreach ($allowed as $mime) {
            if (isset($limits[$mime])) {
                $maxKbByMime[$mime] = $limits[$mime];
            }
        }

        return [
            'allowedMimes' => $allowed,
            'maxKbByMime' => $maxKbByMime,
        ];
    }

    /**
     * UploadedFile を MIME・サイズで検証する
     *
     * @param  UploadedFile $file      アップロードファイル.
     * @param  string       $attribute バリデーション属性名.
     * @return list<string> エラーメッセージ（空なら OK）
     */
    public static function validateFile(UploadedFile $file, string $attribute = 'file'): array
    {
        $mime = strtolower(trim((string) ($file->getMimeType() ?: '')));
        $allowed = self::allowedMimes();

        if ($mime === '' || ! in_array($mime, $allowed, true)) {
            return [
                __('validation.mimetypes', [
                    'attribute' => $attribute,
                    'values' => implode(', ', $allowed),
                ]),
            ];
        }

        $maxKb = self::maxKbForMime($mime);
        if ($maxKb === null) {
            return [
                __('validation.mimetypes', [
                    'attribute' => $attribute,
                    'values' => implode(', ', $allowed),
                ]),
            ];
        }

        $sizeKb = (int) ceil($file->getSize() / 1024);
        if ($sizeKb > $maxKb) {
            return [
                __('validation.max.file', [
                    'attribute' => $attribute,
                    'max' => $maxKb,
                ]),
            ];
        }

        return [];
    }
}
