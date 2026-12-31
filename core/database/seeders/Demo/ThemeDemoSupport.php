<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleEnableFailed;
use App\Domain\Module\Exceptions\ModuleInstallStateConflict;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Domain\Module\Services\ModuleArchivePathResolver;
use App\Domain\Module\Services\ModuleDisableService;
use App\Domain\Module\Services\ModuleEnableService;
use App\Domain\Module\Services\ModuleInstallService;
use App\Models\Article;
use App\Models\Category;
use App\Models\Module;
use App\Models\Page;
use App\Models\Tag;
use App\Support\ModuleRegistry;
use Illuminate\Support\Facades\File;
use Throwable;

/**
 * テーマ別デモシーダが所有する slug の削除ヘルパ
 *
 * DemoContentSeeder の about / contact / hello-shocotte / articles（親一覧）は触らない。
 */
final class ThemeDemoSupport
{
    public const string PACKAGE_DEFAULT = 'default';

    public const string PACKAGE_JOURNAL = 'journal';

    public const string PACKAGE_CORP = 'corp';

    public const string PACKAGE_FOLIO = 'folio';

    public const string PACKAGE_ATELIER = 'atelier';

    /** @var array<string, array{articles: list<string>, pages: list<string>, categories: list<string>, tags: list<string>}> */
    private const array MANIFESTS = [
        self::PACKAGE_DEFAULT => [
            // articles は DefaultThemeDemoArticles::packageOwnedSlugs()（埋め記事含む）
            'articles' => [],
            'pages' => [
                'news',
                'guide',
            ],
            'categories' => [
                'news',
                'guide',
            ],
            'tags' => [
                'beginner',
                'update',
            ],
        ],
        self::PACKAGE_JOURNAL => [
            'articles' => [
                'typography-for-reading',
                'editorial-home-layout',
                'interview-creative-director',
                'weekend-photo-essay',
                'book-notes-spring',
                'navigation-patterns',
            ],
            'pages' => [
                'essay',
                'interview',
                'review',
            ],
            'categories' => [
                'essay',
                'interview',
                'review',
            ],
            'tags' => [
                'photo',
                'reading',
                'design',
            ],
        ],
        self::PACKAGE_CORP => [
            'articles' => [
                'cloudbridge',
                'new-graduate-2026',
                'dx-seminar-2026',
                'cloud-migration-guide-2026',
            ],
            'pages' => [
                'insights',
                'services',
                'consulting',
                'system-development',
                'cloud-migration',
                'careers',
            ],
            'categories' => [
                'press-release',
                'knowledge',
            ],
            'tags' => [
                'release',
                'hiring',
                'seminar',
                'whitepaper',
            ],
        ],
        self::PACKAGE_FOLIO => [
            'articles' => [
                'ink-and-margin',
                'evening-shelf',
                'winter-reading-room',
            ],
            'pages' => [
                'insights',
            ],
            'categories' => [
                'essay',
                'members',
            ],
            'tags' => [
                'reading',
                'editorial',
            ],
        ],
        self::PACKAGE_ATELIER => [
            'articles' => [
                'spring-workshop-open',
                'making-desktop-gearbox',
                'making-hand-crank-lantern',
                'making-brass-crank-toy',
                'making-karakuri-bird',
            ],
            'pages' => [
                'products',
            ],
            'categories' => [
                'notice',
                'process',
            ],
            'tags' => [
                'workshop',
            ],
        ],
    ];

    /**
     * 全テーマデモの差分データを削除（テーマ切替・再投入前に呼ぶ）
     */
    public static function purgeAllPackages(): void
    {
        $articles = [];
        $pages = [];
        $categories = [];
        $tags = [];

        foreach (array_keys(self::MANIFESTS) as $package) {
            $articles = [...$articles, ...self::articleSlugs($package)];
            $pages = [...$pages, ...self::pageSlugs($package)];
            $categories = [...$categories, ...self::categorySlugs($package)];
            $tags = [...$tags, ...self::tagSlugs($package)];
        }

        if ($articles !== []) {
            Article::query()->whereIn('slug', array_values(array_unique($articles)))->delete();
        }

        if ($pages !== []) {
            Page::query()->whereIn('slug', array_values(array_unique($pages)))->delete();
        }

        if ($categories !== []) {
            Category::query()->whereIn('slug', array_values(array_unique($categories)))->delete();
        }

        if ($tags !== []) {
            Tag::query()->whereIn('slug', array_values(array_unique($tags)))->delete();
        }
    }

    /**
     * @param  string $package テーマデモパッケージ ID
     * @return list<string>
     */
    public static function articleSlugs(string $package): array
    {
        if ($package === self::PACKAGE_DEFAULT) {
            return DefaultThemeDemoArticles::packageOwnedSlugs();
        }

        return self::manifest($package)['articles'];
    }

    /**
     * @param  string $package テーマデモパッケージ ID
     * @return list<string>
     */
    public static function pageSlugs(string $package): array
    {
        return self::manifest($package)['pages'];
    }

    /**
     * @param  string $package テーマデモパッケージ ID
     * @return list<string>
     */
    public static function categorySlugs(string $package): array
    {
        return self::manifest($package)['categories'];
    }

    /**
     * @param  string $package テーマデモパッケージ ID
     * @return list<string>
     */
    public static function tagSlugs(string $package): array
    {
        return self::manifest($package)['tags'];
    }

    /**
     * デモ用ディレクトリの署名済み zip を既存の install に渡し、有効化する
     *
     * `shocotte.modules.zip_dir` が空、または対象 zip が無いときは、
     * インストール済みで無効なモジュールだけを有効化する。
     * ソースがあるだけでは installed にしない。
     *
     * @param  string ...$keys モジュールキー（依存順。例: rbac, ec）
     *
     * @throws InvalidModuleArchive         署名・ハッシュ・Manifest が通らない
     * @throws ModuleEnableFailed           Migrate または seed 失敗
     * @throws ModuleInstallStateConflict   依存未インストールなど
     * @throws ModuleLifecycleStateConflict|Throwable 依存未満足など
     */
    public static function ensureModulesEnabled(string ...$keys): void
    {
        $paths = app(ModuleArchivePathResolver::class);
        $install = app(ModuleInstallService::class);
        $enable = app(ModuleEnableService::class);
        $zipDir = rtrim((string) config('shocotte.modules.zip_dir', ''), '/');

        foreach ($keys as $key) {
            self::ensureOneModuleEnabled($key, $paths, $install, $enable, $zipDir);
        }
    }

    /**
     * 1 モジュールを有効化する
     *
     * @param string                    $key     モジュールキー
     * @param ModuleArchivePathResolver $paths   Zip 置き場
     * @param ModuleInstallService      $install インストール
     * @param ModuleEnableService       $enable  有効化
     * @param string                    $zipDir  同梱 Zip ディレクトリ
     *
     * @throws InvalidModuleArchive         署名・ハッシュ・Manifest が通らない
     * @throws ModuleEnableFailed           Migrate または seed 失敗
     * @throws ModuleInstallStateConflict   依存未インストールなど
     * @throws ModuleLifecycleStateConflict 依存未満足など
     * @throws Throwable                    有効化に失敗した場合
     */
    private static function ensureOneModuleEnabled(
        string $key,
        ModuleArchivePathResolver $paths,
        ModuleInstallService $install,
        ModuleEnableService $enable,
        string $zipDir,
    ): void {
        $row = Module::query()->find($key);
        if ($row !== null && $row->enabled) {
            return;
        }

        if ($row === null || ! $row->installed) {
            if (! self::installBundledArchive($key, $row, $paths, $install, $zipDir)) {
                return;
            }
        }

        $enable->enable($key);
    }

    /**
     * 同梱 Zip を storage に置いてインストールする
     *
     * @param string                    $key     モジュールキー
     * @param Module|null               $row     Modules table row
     * @param ModuleArchivePathResolver $paths   Zip 置き場
     * @param ModuleInstallService      $install インストール
     * @param string                    $zipDir  同梱 Zip ディレクトリ
     * @return boolean Zip が無いときは false
     *
     * @throws InvalidModuleArchive       署名・ハッシュ・Manifest が通らない
     * @throws ModuleInstallStateConflict|Throwable 依存未インストールなど
     */
    private static function installBundledArchive(
        string $key,
        ?Module $row,
        ModuleArchivePathResolver $paths,
        ModuleInstallService $install,
        string $zipDir,
    ): bool {
        $bundled = $zipDir === '' ? '' : $zipDir.'/'.$key.'.zip';
        if ($bundled === '' || ! is_file($bundled)) {
            return false;
        }

        $relative = $paths->uploadedArchiveRelativePath($key);
        $destination = $paths->storageAbsolutePath($relative);
        File::ensureDirectoryExists(dirname($destination));
        if (! copy($bundled, $destination)) {
            throw new InvalidModuleArchive([
                'archivePath' => [__('admin.ui.modules.errors.unableToStoreArchive')],
            ]);
        }

        if ($row === null) {
            Module::query()->create([
                'key' => $key,
                'bundled' => false,
                'installed' => false,
                'enabled' => false,
                'archive_path' => $relative,
            ]);
        } else {
            $row->archive_path = $relative;
            $row->save();
        }

        $install->install($key);

        return true;
    }

    /**
     * 有効なモジュールが登録した、テーマデモ投入前の削除処理を実行する
     *
     * 無効なモジュールのデータは残す（無効化でモジュール側のデータを消さないのと同じ扱い）。
     */
    public static function clearModuleDemoData(): void
    {
        app(ModuleRegistry::class)->runThemeDemoResetHooks();
    }

    /**
     * 有効なモジュールを、渡した順に無効化する（未登録・無効なら何もしない）
     *
     * EC は RBAC に依存するため、両方止めるときは ec を先に渡す。
     *
     * @param string ...$keys モジュールキー
     *
     * @throws Throwable 無効化できない状態
     */
    public static function disableModulesIfEnabled(string ...$keys): void
    {
        $disable = app(ModuleDisableService::class);

        foreach ($keys as $key) {
            $row = Module::query()->find($key);
            if ($row === null || ! $row->enabled) {
                continue;
            }

            $disable->disable($key);
        }
    }

    /**
     * 有効な ec を無効化する（未登録・無効なら何もしない）
     *
     * @throws Throwable 無効化できない状態
     */
    public static function disableEcIfEnabled(): void
    {
        self::disableModulesIfEnabled('ec');
    }

    /**
     * @param  string $package テーマデモパッケージ ID
     * @return array{articles: list<string>, pages: list<string>, categories: list<string>, tags: list<string>}
     */
    private static function manifest(string $package): array
    {
        return self::MANIFESTS[$package]
            ?? throw new \InvalidArgumentException("Unknown theme demo package: {$package}");
    }
}
