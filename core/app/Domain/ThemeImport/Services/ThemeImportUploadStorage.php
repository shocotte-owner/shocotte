<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeImport\Exceptions\ThemeImportNotConfigured;
use App\Support\LocalDirectory;
use App\Support\ThemeImportInputFiles;
use App\Support\ThemeImportManifest;
use App\Support\ThemeImportMediaPath;
use App\Support\ThemeImportPartUploadRules;
use App\Support\ThemePreviewTop;
use App\Support\ThemeTokensAppend;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/**
 * テーマ取り込みアップロードを一時ディレクトリへ保存する
 */
final class ThemeImportUploadStorage
{
    /**
     * アップロード部品を一時ディレクトリへ保存する
     *
     * @param  list<UploadedFile>      $parts         部品 HTML・メタ・テーマメディア
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @return array{htmlPaths: list<string>, manifest: ThemeImportManifest}
     *
     * @throws ThemeImportNotConfigured 一時ディレクトリ作成失敗.
     * @throws ValidationException      不明ファイルまたは不正メタ.
     */
    public function saveUploadedParts(
        array $parts,
        array $declaredPaths = [],
    ): array {
        $tempDir = sys_get_temp_dir().'/shocotte-theme-import-'.uniqid('', true);
        if (! mkdir($tempDir) && ! is_dir($tempDir)) {
            throw new ThemeImportNotConfigured(__('admin.errors.theme_import_temp_dir_failed'));
        }

        $savedHtml = [];
        $manifest = null;
        $errors = [];

        foreach ($parts as $index => $file) {
            $originalName = ThemeImportPartUploadRules::resolveUploadName(
                $file,
                $this->declaredPathForIndex($declaredPaths, $index),
            );
            $stored = $this->storeUploadFile(
                file: $file,
                originalName: $originalName,
                tempDir: $tempDir,
                index: $index,
                manifest: $manifest,
            );

            if ($stored['error'] !== null) {
                $errors = array_merge($errors, $stored['error']);

                continue;
            }

            if ($stored['manifest'] !== null) {
                $manifest = $stored['manifest'];
            }

            if ($stored['htmlPath'] !== null) {
                $savedHtml[] = $stored['htmlPath'];
            }
        }

        if ($errors !== []) {
            LocalDirectory::removeRecursively($tempDir);
            throw ValidationException::withMessages($errors);
        }

        $resolvedManifest = $this->requireSavedManifest($manifest, $savedHtml, $tempDir);
        $this->assertDeclaredMediaPresent($resolvedManifest, $tempDir);

        return [
            'htmlPaths' => $savedHtml,
            'manifest' => $resolvedManifest,
        ];
    }

    /**
     * 保存結果が取り込み可能か検証し、メタファイルを返す
     *
     * @param  ThemeImportManifest|null $manifest  メタファイル
     * @param  list<string>             $savedHtml 保存済み HTML
     * @param  string                   $tempDir   一時ディレクトリ
     *
     * @throws ValidationException Required files are missing.
     */
    private function requireSavedManifest(
        ?ThemeImportManifest $manifest,
        array $savedHtml,
        string $tempDir,
    ): ThemeImportManifest {
        if ($manifest === null) {
            LocalDirectory::removeRecursively($tempDir);
            throw ValidationException::withMessages([
                'parts' => [
                    __('admin.errors.theme_required_file_missing', [
                        'file' => ThemeImportInputFiles::manifestFileName(),
                    ]),
                ],
            ]);
        }

        if ($savedHtml === []) {
            LocalDirectory::removeRecursively($tempDir);
            throw ValidationException::withMessages([
                'parts' => [__('admin.errors.theme_html_required')],
            ]);
        }

        return $manifest;
    }

    /**
     * partsPaths の index 値を取り出す
     *
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @param  integer                 $index         配列インデックス
     */
    private function declaredPathForIndex(array $declaredPaths, int $index): ?string
    {
        if (! array_key_exists($index, $declaredPaths)) {
            return null;
        }

        $value = $declaredPaths[$index];

        return is_string($value) ? $value : null;
    }

    /**
     * manifest.media に列挙したファイルが一時 dir にあるか確認する
     *
     * @param  ThemeImportManifest $manifest メタ
     * @param  string              $tempDir  一時ディレクトリ
     *
     * @throws ValidationException メディア欠落.
     */
    private function assertDeclaredMediaPresent(
        ThemeImportManifest $manifest,
        string $tempDir,
    ): void {
        $missing = [];
        foreach ($manifest->media as $relativePath) {
            if (! is_file($tempDir.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $relativePath))) {
                $missing[] = $relativePath;
            }
        }

        if ($missing === []) {
            return;
        }

        LocalDirectory::removeRecursively($tempDir);
        throw ValidationException::withMessages([
            'parts' => [
                __('admin.errors.theme_media_missing', [
                    'file' => ThemeImportInputFiles::manifestFileName(),
                    'missing' => implode(', ', $missing),
                ]),
            ],
        ]);
    }

    /**
     * 単一アップロードファイルを保存する
     *
     * @param  UploadedFile             $file         アップロードファイル
     * @param  string                   $originalName 元ファイル名または相対パス
     * @param  string                   $tempDir      一時ディレクトリ
     * @param  integer                  $index        配列インデックス
     * @param  ThemeImportManifest|null $manifest     既存メタ
     * @return array{manifest: ThemeImportManifest|null, htmlPath: string|null, error: array<string, list<string>>|null}
     */
    private function storeUploadFile(
        UploadedFile $file,
        string $originalName,
        string $tempDir,
        int $index,
        ?ThemeImportManifest $manifest,
    ): array {
        if (ThemeImportInputFiles::isManifestFileName($originalName)) {
            return $this->storeManifestUpload($file, $originalName, $tempDir, $index, $manifest);
        }

        if (ThemeImportMediaPath::isValidRelativePath($originalName)) {
            return $this->storeMediaUpload($file, $originalName, $tempDir, $index);
        }

        if (ThemePreviewTop::isCandidateFileName($originalName)) {
            return $this->storePreviewTopUpload($file, $originalName, $tempDir, $index);
        }

        if (ThemeTokensAppend::isFileName($originalName)) {
            $file->move($tempDir, $originalName);

            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => null,
            ];
        }

        if (! ThemeImportInputFiles::isAllowed($originalName)) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => [
                    "parts.{$index}" => [
                        sprintf('Unknown theme part file "%s".', $originalName),
                    ],
                ],
            ];
        }

        $file->move($tempDir, $originalName);

        return [
            'manifest' => null,
            'htmlPath' => $tempDir.DIRECTORY_SEPARATOR.$originalName,
            'error' => null,
        ];
    }

    /**
     * TOP キャプチャをテーマ入力直下へ保存する
     *
     * @param  UploadedFile $file         アップロードファイル
     * @param  string       $originalName 候補ファイル名
     * @param  string       $tempDir      一時ディレクトリ
     * @param  integer      $index        配列インデックス
     * @return array{manifest: ThemeImportManifest|null, htmlPath: string|null, error: array<string, list<string>>|null}
     */
    private function storePreviewTopUpload(
        UploadedFile $file,
        string $originalName,
        string $tempDir,
        int $index,
    ): array {
        $mimeErrors = ThemePreviewTop::validateUploadedFile($file, $originalName);
        if ($mimeErrors !== []) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => ["parts.{$index}" => $mimeErrors],
            ];
        }

        $file->move($tempDir, $originalName);

        return [
            'manifest' => null,
            'htmlPath' => null,
            'error' => null,
        ];
    }

    /**
     * テーマメディアを media/ 配下へ保存する
     *
     * @param  UploadedFile $file         アップロードファイル
     * @param  string       $originalName Parts 相対パス（例: media/foo.png）
     * @param  string       $tempDir      一時ディレクトリ
     * @param  integer      $index        配列インデックス
     * @return array{manifest: ThemeImportManifest|null, htmlPath: string|null, error: array<string, list<string>>|null}
     */
    private function storeMediaUpload(
        UploadedFile $file,
        string $originalName,
        string $tempDir,
        int $index,
    ): array {
        $mimeErrors = ThemeImportMediaPath::validateUploadedFile($file, $originalName);
        if ($mimeErrors !== []) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => ["parts.{$index}" => $mimeErrors],
            ];
        }

        $destination = $tempDir.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $originalName);
        $directory = dirname($destination);
        if (! is_dir($directory) && ! mkdir($directory, 0777, true) && ! is_dir($directory)) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => [
                    "parts.{$index}" => ['Failed to store theme media file.'],
                ],
            ];
        }

        $file->move($directory, basename($destination));

        return [
            'manifest' => null,
            'htmlPath' => null,
            'error' => null,
        ];
    }

    /**
     * メタファイルアップロードを保存する
     *
     * @param  UploadedFile             $file         アップロードファイル
     * @param  string                   $originalName 元ファイル名
     * @param  string                   $tempDir      一時ディレクトリ
     * @param  integer                  $index        配列インデックス
     * @param  ThemeImportManifest|null $manifest     既存メタ
     * @return array{manifest: ThemeImportManifest|null, htmlPath: string|null, error: array<string, list<string>>|null}
     */
    private function storeManifestUpload(
        UploadedFile $file,
        string $originalName,
        string $tempDir,
        int $index,
        ?ThemeImportManifest $manifest,
    ): array {
        if ($manifest !== null) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => [
                    'parts' => [
                        __('admin.errors.theme_manifest_only_one', [
                            'file' => ThemeImportInputFiles::manifestFileName(),
                        ]),
                    ],
                ],
            ];
        }

        try {
            $raw = (string) file_get_contents((string) $file->getRealPath());
            $parsedManifest = ThemeImportManifest::parse($raw);
        } catch (InvalidArgumentException $exception) {
            return [
                'manifest' => null,
                'htmlPath' => null,
                'error' => ["parts.{$index}" => [$exception->getMessage()]],
            ];
        }

        $file->move($tempDir, $originalName);

        return [
            'manifest' => $parsedManifest,
            'htmlPath' => null,
            'error' => null,
        ];
    }
}
