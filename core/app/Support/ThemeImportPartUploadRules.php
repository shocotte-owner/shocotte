<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\UploadedFile;

/**
 * テーマ取り込み multipart の部品ファイル検証
 */
final class ThemeImportPartUploadRules
{
    /**
     * アップロード部品の件数・エラーを検証する
     *
     * @param  list<UploadedFile>      $parts         部品ファイル
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @return array<string, list<string>>
     */
    public static function validateMultipartParts(
        array $parts,
        array $declaredPaths = [],
    ): array {
        $errors = [];
        $manifestCount = 0;
        $htmlCount = 0;

        foreach ($parts as $index => $file) {
            $originalName = self::resolveUploadName(
                $file,
                self::declaredPathAt($declaredPaths, $index),
            );

            $classified = self::classifyPartUpload($file, $originalName);
            match ($classified['kind']) {
                'manifest' => $manifestCount += 1,
                'html' => $htmlCount += 1,
                'ok' => null,
                'error' => $errors["parts.{$index}"] = $classified['messages'],
            };
        }

        return array_merge(
            $errors,
            self::requiredPartPresenceErrors($manifestCount, $htmlCount),
        );
    }

    /**
     * 1 部品の種別と MIME エラーを分類する
     *
     * @param  UploadedFile $file         部品ファイル
     * @param  string       $originalName 解決済み相対名
     * @return array{kind: 'manifest'|'html'|'ok'|'error', messages: list<string>}
     */
    private static function classifyPartUpload(UploadedFile $file, string $originalName): array
    {
        if (ThemeImportInputFiles::isManifestFileName($originalName)) {
            return ['kind' => 'manifest', 'messages' => []];
        }

        if (ThemeImportInputFiles::isAllowed($originalName)) {
            return ['kind' => 'html', 'messages' => []];
        }

        if (ThemePreviewTop::isCandidateFileName($originalName)) {
            return self::mimeResult(
                ThemePreviewTop::validateUploadedFile($file, $originalName),
            );
        }

        if (ThemeTokensAppend::isFileName($originalName)) {
            return ['kind' => 'ok', 'messages' => []];
        }

        if (ThemeImportMediaPath::isValidRelativePath($originalName)) {
            return self::mimeResult(
                ThemeImportMediaPath::validateUploadedFile($file, $originalName),
            );
        }

        return [
            'kind' => 'error',
            'messages' => [
                sprintf('Unknown theme import file "%s".', $originalName),
            ],
        ];
    }

    /**
     * MIME 検証結果を分類へ写す
     *
     * @param  list<string> $mimeErrors MIME エラー
     * @return array{kind: 'ok'|'error', messages: list<string>}
     */
    private static function mimeResult(array $mimeErrors): array
    {
        if ($mimeErrors === []) {
            return ['kind' => 'ok', 'messages' => []];
        }

        return ['kind' => 'error', 'messages' => $mimeErrors];
    }

    /**
     * manifest／HTML 必須件数のエラー
     *
     * @param  integer $manifestCount メタ件数
     * @param  integer $htmlCount     HTML 件数
     * @return array<string, list<string>>
     */
    private static function requiredPartPresenceErrors(
        int $manifestCount,
        int $htmlCount,
    ): array {
        if ($manifestCount === 0) {
            return [
                'parts' => [
                    __('admin.errors.theme_required_file_missing', [
                        'file' => ThemeImportInputFiles::manifestFileName(),
                    ]),
                ],
            ];
        }

        if ($manifestCount > 1) {
            return [
                'parts' => [
                    __('admin.errors.theme_manifest_only_one', [
                        'file' => ThemeImportInputFiles::manifestFileName(),
                    ]),
                ],
            ];
        }

        if ($htmlCount === 0) {
            return [
                'parts' => [__('admin.errors.theme_html_required')],
            ];
        }

        return [];
    }

    /**
     * アップロードの相対名を解決する（partsPaths を優先）
     *
     * PHP は Content-Disposition の filename からディレクトリを落とすことがある。
     * クライアントが送る partsPaths で media/ 付きを復元する
     *
     * @param  UploadedFile $file         部品ファイル
     * @param  string|null  $declaredPath Declared relative path from partsPaths
     */
    public static function resolveUploadName(
        UploadedFile $file,
        ?string $declaredPath,
    ): string {
        if ($declaredPath !== null && trim($declaredPath) !== '') {
            $fromDeclared = self::normalizeUploadName($declaredPath);
            if (ThemeImportInputFiles::isAllowedUploadName($fromDeclared)) {
                return $fromDeclared;
            }
        }

        return self::normalizeUploadName(self::clientUploadPath($file));
    }

    /**
     * アップロードのクライアント相対パス（media/ 付きを含む）
     *
     * Symfony の getClientOriginalName() は basename のみ返すため、
     * getClientOriginalPath() を使う
     *
     * @param  UploadedFile $file 部品ファイル
     */
    public static function clientUploadPath(UploadedFile $file): string
    {
        return (string) $file->getClientOriginalPath();
    }

    /**
     * アップロード名を相対パスとして正規化する
     *
     * 受理するのは media/file.ext、または {dir}/media/file.ext（media 直下のみ）
     *
     * @param  string $originalName Content-Disposition の filename / path
     */
    public static function normalizeUploadName(string $originalName): string
    {
        $normalized = str_replace('\\', '/', $originalName);
        $normalized = ltrim($normalized, '/');

        if ($normalized === '' || str_contains($normalized, '..')) {
            return basename(str_replace('\\', '/', $originalName));
        }

        /** @var list<string> $segments */
        $segments = array_values(array_filter(
            explode('/', $normalized),
            static fn (string $segment): bool => $segment !== '',
        ));

        return self::normalizeUploadSegments($normalized, $segments);
    }

    /**
     * セグメント列から取込用相対名を決める
     *
     * @param  string       $normalized 正規化済みパス
     * @param  list<string> $segments   パス断片
     */
    private static function normalizeUploadSegments(string $normalized, array $segments): string
    {
        $count = count($segments);

        if ($count === 1) {
            return $segments[0];
        }

        if ($count === 2 && $segments[0] === 'media') {
            return ThemeImportMediaPath::isValidRelativePath($normalized)
                ? $normalized
                : $segments[1];
        }

        if ($count === 3 && $segments[1] === 'media') {
            $candidate = 'media/'.$segments[2];

            return ThemeImportMediaPath::isValidRelativePath($candidate)
                ? $candidate
                : $segments[2];
        }

        return basename($normalized);
    }

    /**
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @param  integer                 $index         配列インデックス
     */
    private static function declaredPathAt(array $declaredPaths, int $index): ?string
    {
        if (! array_key_exists($index, $declaredPaths)) {
            return null;
        }

        $value = $declaredPaths[$index];

        return is_string($value) ? $value : null;
    }
}
