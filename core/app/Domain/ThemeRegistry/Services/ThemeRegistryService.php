<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Services;

use App\Domain\ThemeRegistry\Dto\RegisteredThemeEntry;
use App\Domain\ThemeRegistry\Exceptions\ThemeRegistryNotConfigured;
use App\Support\ThemeBuiltinSlugs;
use App\Support\ThemeImportSlug;
use App\Support\ThemePreviewTop;
use App\Support\ThemeWebPath;
use InvalidArgumentException;

/**
 * web/src/themes/ から登録済みテーマ一覧を解決する
 */
final class ThemeRegistryService
{
    private const string RESERVED_SHARED = '_shared';

    /** @var list<string> */
    private const array REQUIRED_FILES = [
        'theme.meta.ts',
        'index.ts',
        'layout.tsx',
        'tokens.css',
    ];

    /**
     * 登録済みテーマ一覧を返す
     *
     * @return list<RegisteredThemeEntry>
     *
     * @throws ThemeRegistryNotConfigured Web path is not configured.
     */
    public function listRegistered(): array
    {
        $themesDir = $this->resolveThemesDirectory();
        $entries = [];

        foreach (scandir($themesDir) ?: [] as $item) {
            $entry = $this->entryFromThemeDirectory($item, $themesDir);
            if ($entry === null) {
                continue;
            }

            $entries[] = $entry;
        }

        usort(
            $entries,
            static fn (RegisteredThemeEntry $left, RegisteredThemeEntry $right): int => $left->slug <=> $right->slug,
        );

        return $entries;
    }

    /**
     * テーマディレクトリ 1 件から一覧エントリを組み立てる
     *
     * @param  string $slug      ディレクトリ名（識別子候補）
     * @param  string $themesDir Themes ルート
     */
    private function entryFromThemeDirectory(string $slug, string $themesDir): ?RegisteredThemeEntry
    {
        if ($slug === '.' || $slug === '..') {
            return null;
        }

        $themeDir = $themesDir.DIRECTORY_SEPARATOR.$slug;
        if (! is_dir($themeDir)) {
            return null;
        }

        if ($slug === self::RESERVED_SHARED) {
            return null;
        }

        if (! $this->hasRequiredThemeFiles($themeDir)) {
            return null;
        }

        try {
            $meta = $this->parseThemeMeta($themeDir.DIRECTORY_SEPARATOR.'theme.meta.ts');
        } catch (InvalidArgumentException) {
            return null;
        }

        $hasPreview = ThemePreviewTop::resolveAbsolutePath($themeDir) !== null;

        return new RegisteredThemeEntry(
            slug: $slug,
            name: $meta['name'],
            description: $meta['description'],
            coversMember: $meta['coversMember'],
            coversEc: $meta['coversEc'],
            version: $meta['version'],
            origin: ThemeBuiltinSlugs::isBuiltin($slug) ? 'builtin' : 'custom',
            previewTopUrl: $hasPreview ? ThemePreviewTop::adminApiPath($slug) : null,
        );
    }

    /**
     * 必須ファイルが揃った登録済みテーマのディレクトリパスを返す
     *
     * @param  string $slug テーマ識別子
     * @return string|null 存在しない・不完全なら null
     *
     * @throws ThemeRegistryNotConfigured Web path is not configured.
     * @throws InvalidArgumentException    Slug is invalid.
     */
    public function resolveRegisteredThemePath(string $slug): ?string
    {
        ThemeImportSlug::assertValid($slug);

        $themesDir = $this->resolveThemesDirectory();
        $themeDir = $themesDir.DIRECTORY_SEPARATOR.$slug;
        if (! is_dir($themeDir) || ! $this->hasRequiredThemeFiles($themeDir)) {
            return null;
        }

        return $themeDir;
    }

    /**
     * 登録済みテーマの TOP キャプチャ絶対パスを返す
     *
     * @param  string $slug テーマ識別子
     * @return string|null テーマ欠如・キャプチャ無しは null
     *
     * @throws ThemeRegistryNotConfigured Web path is not configured.
     * @throws InvalidArgumentException    Slug is invalid.
     */
    public function resolvePreviewTopAbsolutePath(string $slug): ?string
    {
        $themeDir = $this->resolveRegisteredThemePath($slug);
        if ($themeDir === null) {
            return null;
        }

        return ThemePreviewTop::resolveAbsolutePath($themeDir);
    }

    /**
     * themes ディレクトリの絶対パスを返す
     *
     * @throws ThemeRegistryNotConfigured Web path is not configured.
     */
    private function resolveThemesDirectory(): string
    {
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeRegistryNotConfigured(
                __('admin.errors.web_path_missing'),
            );
        }

        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        if (! is_dir($themesDir)) {
            throw new ThemeRegistryNotConfigured(
                __('admin.errors.themes_dir_missing'),
            );
        }

        return $themesDir;
    }

    /**
     * 必須ファイルが揃っているか
     *
     * @param  string $themeDir テーマディレクトリ
     */
    private function hasRequiredThemeFiles(string $themeDir): bool
    {
        foreach (self::REQUIRED_FILES as $file) {
            if (! is_file($themeDir.DIRECTORY_SEPARATOR.$file)) {
                return false;
            }
        }

        return true;
    }

    /**
     * theme.meta.ts からメタ情報を抽出する
     *
     * @param  string $filePath Theme.meta.ts のパス
     * @return array{name: string, description: string, coversMember: bool, coversEc: bool, version: string}
     *
     * @throws InvalidArgumentException Meta fields are missing.
     */
    private function parseThemeMeta(string $filePath): array
    {
        if (! is_file($filePath)) {
            throw new InvalidArgumentException(
                sprintf('theme.meta.ts not found: %s', $filePath),
            );
        }

        $content = (string) file_get_contents($filePath);
        $name = $this->matchMetaField($content, 'name');
        $description = $this->matchMetaFieldAllowEmpty($content, 'description');
        $version = $this->matchMetaField($content, 'version');

        if ($name === null || $version === null) {
            throw new InvalidArgumentException(
                sprintf('%s: theme.meta.ts must export name and version strings', $filePath),
            );
        }

        return [
            'name' => $name,
            'description' => $description,
            'coversMember' => $this->matchMetaBoolean($content, 'coversMember'),
            'coversEc' => $this->matchMetaBoolean($content, 'coversEc'),
            'version' => $version,
        ];
    }

    /**
     * theme.meta.ts 内の boolean フィールドを抽出する（省略時は false）
     *
     * @param  string $content ファイル本文
     * @param  string $field   フィールド名
     */
    private function matchMetaBoolean(string $content, string $field): bool
    {
        $pattern = sprintf('/%s:\s*(true|false)/', preg_quote($field, '/'));
        if (preg_match($pattern, $content, $matches) !== 1) {
            return false;
        }

        return $matches[1] === 'true';
    }

    /**
     * theme.meta.ts 内の説明フィールドを抽出する（空文字を許容）
     *
     * @param  string $content ファイル本文
     * @param  string $field   フィールド名
     */
    private function matchMetaFieldAllowEmpty(string $content, string $field): string
    {
        $pattern = sprintf('/%s:\s*[\'"]([^\'"]*)[\'"]/', preg_quote($field, '/'));
        if (preg_match($pattern, $content, $matches) !== 1) {
            return '';
        }

        return $matches[1];
    }

    /**
     * theme.meta.ts 内の文字列フィールドを正規表現で抽出する
     *
     * @param  string $content ファイル本文
     * @param  string $field   フィールド名
     */
    private function matchMetaField(string $content, string $field): ?string
    {
        $pattern = sprintf('/%s:\s*[\'"]([^\'"]+)[\'"]/', preg_quote($field, '/'));
        if (preg_match($pattern, $content, $matches) !== 1) {
            return null;
        }

        return $matches[1];
    }
}
