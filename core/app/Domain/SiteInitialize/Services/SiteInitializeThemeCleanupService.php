<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Services;

use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeRegistryRegenerationFailed;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Support\LocalDirectory;
use App\Support\ThemeBuiltinSlugs;
use App\Support\ThemeWebPath;
use FilesystemIterator;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use SplFileInfo;
use ZipArchive;

/**
 * サイト初期化時の追加テーマ削除とバックアップ同梱
 */
final class SiteInitializeThemeCleanupService
{
    private const string SHARED_SLUG = '_shared';

    private const string ZIP_SRC_PREFIX = 'themes/src/';

    private const string ZIP_PUBLIC_PREFIX = 'themes/public/';

    /**
     * @param ThemeTopLayoutArchiveService   $topLayoutArchive TOP アーカイブ
     * @param ThemeRegistryRegenerateService $regenerate       Registry 再生成
     */
    public function __construct(
        private ThemeTopLayoutArchiveService $topLayoutArchive,
        private ThemeRegistryRegenerateService $regenerate,
    ) {}

    /**
     * 初期化後も残すディレクトリ名（同梱テーマ + 共有）
     *
     * @return list<string>
     */
    public function retainDirectoryNames(): array
    {
        return [...ThemeBuiltinSlugs::SLUGS, self::SHARED_SLUG];
    }

    /**
     * 削除対象のテーマ識別子（src/themes 直下。残す分は除く）
     *
     * @param string|null $webPath Web ルート（省略時は設定から）
     * @return list<string>
     */
    public function listRemovableSlugs(?string $webPath = null): array
    {
        $resolved = $webPath ?? ThemeWebPath::resolve();
        $themesDir = $this->srcThemesDirectory($resolved);
        if ($themesDir === null) {
            return [];
        }

        $retain = $this->retainDirectoryNames();
        $slugs = [];
        foreach (scandir($themesDir) ?: [] as $entry) {
            if ($entry === '.' || $entry === '..') {
                continue;
            }
            $path = $themesDir.DIRECTORY_SEPARATOR.$entry;
            if (! is_dir($path)) {
                continue;
            }
            if (in_array($entry, $retain, true)) {
                continue;
            }
            $slugs[] = $entry;
        }

        sort($slugs);

        return $slugs;
    }

    /**
     * 削除対象テーマを zip に同梱する（SQL 以外）
     *
     * @param ZipArchive   $zip     開いた zip
     * @param list<string> $slugs   削除対象
     * @param string|null  $webPath Web ルート
     *
     * @throws RuntimeException ファイルを zip に追加できないとき
     */
    public function appendRemovableThemesToZip(ZipArchive $zip, array $slugs, ?string $webPath = null): void
    {
        if ($slugs === []) {
            return;
        }

        $resolved = $webPath ?? ThemeWebPath::resolve();
        $srcThemes = $this->srcThemesDirectory($resolved);
        $publicThemes = $this->publicThemesDirectory($resolved);

        foreach ($slugs as $slug) {
            if ($srcThemes !== null) {
                $srcPath = $srcThemes.DIRECTORY_SEPARATOR.$slug;
                if (is_dir($srcPath)) {
                    $this->addDirectoryToZip($zip, $srcPath, self::ZIP_SRC_PREFIX.$slug);
                }
            }
            if ($publicThemes !== null) {
                $publicPath = $publicThemes.DIRECTORY_SEPARATOR.$slug;
                if (is_dir($publicPath)) {
                    $this->addDirectoryToZip($zip, $publicPath, self::ZIP_PUBLIC_PREFIX.$slug);
                }
            }
        }
    }

    /**
     * 追加テーマを削除し、registry を再生成する
     *
     * @param list<string>|null $slugs   省略時は列挙結果
     * @param string|null       $webPath Web ルート
     *
     * @throws RegisteredThemeRegistryRegenerationFailed Registry 再生成失敗時
     */
    public function removeRemovableThemes(?array $slugs = null, ?string $webPath = null): void
    {
        $resolved = $webPath ?? ThemeWebPath::resolve();
        $targets = $slugs ?? $this->listRemovableSlugs($resolved);
        if ($targets === [] || $resolved === '' || ! is_dir($resolved)) {
            return;
        }

        $srcThemes = $this->srcThemesDirectory($resolved);
        $publicThemes = $this->publicThemesDirectory($resolved);

        foreach ($targets as $slug) {
            if ($srcThemes !== null) {
                LocalDirectory::removeRecursively($srcThemes.DIRECTORY_SEPARATOR.$slug);
            }
            if ($publicThemes !== null) {
                LocalDirectory::removeRecursively($publicThemes.DIRECTORY_SEPARATOR.$slug);
            }
            $this->topLayoutArchive->forget($slug);
        }

        [$registryOk] = $this->regenerate->run($resolved);
        if (! $registryOk) {
            throw new RegisteredThemeRegistryRegenerationFailed(
                'Theme registry generation failed after site initialize theme cleanup.',
            );
        }
    }

    /**
     * @param string $webPath Web ルート
     */
    private function srcThemesDirectory(string $webPath): ?string
    {
        if ($webPath === '') {
            return null;
        }
        $path = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';

        return is_dir($path) ? $path : null;
    }

    /**
     * @param string $webPath Web ルート
     */
    private function publicThemesDirectory(string $webPath): ?string
    {
        if ($webPath === '') {
            return null;
        }
        $path = $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes';

        return is_dir($path) ? $path : null;
    }

    /**
     * ディレクトリを zip 内プレフィックス付きで再帰追加する
     *
     * @param ZipArchive $zip         開いた zip
     * @param string     $absoluteDir 追加するディレクトリ
     * @param string     $zipPrefix   Zip 内の相対プレフィックス（末尾スラッシュなし可）
     *
     * @throws RuntimeException 追加失敗時
     */
    private function addDirectoryToZip(ZipArchive $zip, string $absoluteDir, string $zipPrefix): void
    {
        $prefix = rtrim(str_replace('\\', '/', $zipPrefix), '/');
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($absoluteDir, FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST,
        );

        /** @var SplFileInfo $item */
        foreach ($iterator as $item) {
            $fullPath = $item->getPathname();
            $relative = substr($fullPath, strlen($absoluteDir));
            $relative = ltrim(str_replace('\\', '/', $relative), '/');
            $entryName = $relative === '' ? $prefix : $prefix.'/'.$relative;

            if ($item->isDir()) {
                if ($zip->addEmptyDir($entryName) === false) {
                    throw new RuntimeException('Unable to add theme directory to backup zip: '.$entryName);
                }

                continue;
            }

            if (! $item->isFile()) {
                continue;
            }

            if ($zip->addFile($fullPath, $entryName) !== true) {
                throw new RuntimeException('Unable to add theme file to backup zip: '.$entryName);
            }
        }
    }
}
