<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeDeletionForbidden;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeNotFound;
use App\Domain\ThemeRegistry\Services\ThemeRegistryDeletionService;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Domain\ThemeRegistry\Services\ThemeRegistryService;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** ThemeRegistryDeletionService の単体テスト */
final class ThemeRegistryDeletionServiceTest extends TestCase
{
    use RefreshDatabase;

    /** default は削除禁止 */
    #[Test]
    public function test_delete_rejects_default_theme(): void
    {
        $service = $this->makeService();

        $this->expectException(RegisteredThemeDeletionForbidden::class);
        $service->delete('default');
    }

    /** 存在しないテーマは NotFound */
    #[Test]
    public function test_delete_rejects_missing_theme(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $service = $this->makeService();

        $this->expectException(RegisteredThemeNotFound::class);
        $service->delete('missing-unit-theme');

        LocalDirectory::removeRecursively($webPath);
    }

    /** カスタムテーマを削除できる */
    #[Test]
    public function test_delete_removes_theme_directory(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-delete', 'Unit Delete', 'remove');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $service = $this->makeService();
        $result = $service->delete('unit-delete');

        $this->assertFalse($result->activeThemeReset);
        $this->assertFalse(is_dir($themesDir.DIRECTORY_SEPARATOR.'unit-delete'));
        $this->assertFalse(is_dir(
            $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.'unit-delete',
        ));

        LocalDirectory::removeRecursively($webPath);
    }

    /** public/themes/{slug} も削除する */
    #[Test]
    public function test_delete_removes_public_theme_media_directory(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-public-media', 'Unit Public', 'media');
        $publicMedia = $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes'
            .DIRECTORY_SEPARATOR.'unit-public-media'.DIRECTORY_SEPARATOR.'media';
        mkdir($publicMedia, 0777, true);
        file_put_contents($publicMedia.DIRECTORY_SEPARATOR.'hero.png', 'PNG');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $service = $this->makeService();
        $service->delete('unit-public-media');

        $this->assertFalse(is_dir(
            $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.'unit-public-media',
        ));

        LocalDirectory::removeRecursively($webPath);
    }

    /** active_theme を default に戻す */
    #[Test]
    public function test_delete_resets_active_theme_setting(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-active', 'Unit Active', 'active');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'unit-active', 'public_visible' => true],
        );

        $service = $this->makeService();
        $result = $service->delete('unit-active');

        $this->assertTrue($result->activeThemeReset);
        $this->assertSame(
            'default',
            Setting::query()->where('key', 'active_theme')->value('value'),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * 非 active 削除はアーカイブだけ消し、ライブと他 slug は残す
     *
     * @throws JsonException JSON encode failed.
     */
    #[Test]
    public function test_delete_forgets_archive_and_leaves_live(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-delete', 'Unit Delete', 'remove');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $live = $this->htmlSectionsJson('live-html', '<p>残すライブ</p>');
        $deleted = $this->htmlSectionsJson('deleted-html', '<p>消すアーカイブ</p>');
        $other = $this->htmlSectionsJson('other-html', '<p>残す他テーマ</p>');
        $this->writeLive($live);
        $archive = $this->topLayoutArchive();
        $archive->put('unit-delete', $deleted);
        $archive->put('journal', $other);

        $result = $this->makeService()->delete('unit-delete');

        $this->assertFalse($result->activeThemeReset);
        $this->assertNull($archive->find('unit-delete'));
        $this->assertSame($live, $this->liveValue(TopSectionsSettingKey::Sections));
        $storedOther = $archive->find('journal');
        $this->assertNotNull($storedOther);
        $this->assertSame($other, $storedOther->topSections);
        $this->assertStringContainsString('残すライブ', (string) $this->liveValue(TopSectionsSettingKey::Sections));

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * active 削除は default アーカイブをライブへ戻す。削除 slug のアーカイブは残さない
     *
     * @throws JsonException JSON encode failed.
     */
    #[Test]
    public function test_delete_active_restores_default_archive_and_forgets_deleted(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-active', 'Unit Active', 'active');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'unit-active', 'public_visible' => true],
        );
        $live = $this->htmlSectionsJson('active-html', '<p>削除するテーマのライブ</p>');
        $defaultHtml = $this->htmlSectionsJson('default-html', '<p>default退避</p>');
        $this->writeLive($live);
        $archive = $this->topLayoutArchive();
        $archive->put('unit-active', $this->htmlSectionsJson('gone', '<p>消える</p>'));
        $archive->put('default', $defaultHtml);

        $result = $this->makeService()->delete('unit-active');

        $this->assertTrue($result->activeThemeReset);
        $this->assertNull($archive->find('unit-active'));
        $this->assertSame($defaultHtml, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertStringNotContainsString(
            '削除するテーマのライブ',
            (string) $this->liveValue(TopSectionsSettingKey::Sections),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * active 削除で default アーカイブが無ければ空 TOP。デモ HTML は入れない
     *
     * @throws JsonException JSON encode failed.
     */
    #[Test]
    public function test_delete_active_without_default_archive_clears_live(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'unit-active', 'Unit Active', 'active');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'unit-active', 'public_visible' => true],
        );
        $live = $this->htmlSectionsJson('active-html', '<p>前テーマ本文</p>');
        $this->writeLive($live);

        $this->makeService()->delete('unit-active');

        $this->assertSame('[]', $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertStringNotContainsString('前テーマ本文', (string) $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertNotSame(
            (app(TopSectionsService::class))->demoHtmlAndArticlesJson(
                ['ja' => 'Shocotte', 'en' => 'Shocotte'],
                ['ja' => '汎用 CMS', 'en' => 'A general-purpose CMS'],
            ),
            $this->liveValue(TopSectionsSettingKey::Sections),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** 削除サービスを組み立てる */
    private function makeService(): ThemeRegistryDeletionService
    {
        return new ThemeRegistryDeletionService(
            new ThemeRegistryService,
            new ThemeRegistryRegenerateService,
            new SettingWriteService,
            $this->topLayoutArchive(),
        );
    }

    /** TOP アーカイブ Service */
    private function topLayoutArchive(): ThemeTopLayoutArchiveService
    {
        return new ThemeTopLayoutArchiveService(
            new SettingReadService,
            new SettingWriteService,
            app(TopSectionsService::class),
        );
    }

    /**
     * html 1 件の JSON
     *
     * @param  string $id       セクション ID
     * @param  string $bodyHtml 本文
     *
     * @throws JsonException JSON encode failed.
     */
    private function htmlSectionsJson(string $id, string $bodyHtml): string
    {
        return json_encode([
            ['id' => $id, 'type' => 'html', 'bodyHtml' => $bodyHtml],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * ライブ TOP を書く
     *
     * @param string $sectionsJson TOP sections JSON
     */
    private function writeLive(string $sectionsJson): void
    {
        (new SettingWriteService)->saveValues([
            TopSectionsSettingKey::Sections->value => $sectionsJson,
        ]);
    }

    /**
     * ライブ設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveValue(TopSectionsSettingKey $key): ?string
    {
        $value = Setting::query()->where('key', $key->value)->value('value');

        return $value === null ? null : (string) $value;
    }

    /** 一時 web ツリーを作る */
    private function makeTemporaryWebTree(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-deletion-'.uniqid('', true);
        mkdir($path);

        return $path;
    }

    /**
     * 最小テーマディレクトリを書き込む
     *
     * @param  string $themesDir   Themes ルート
     * @param  string $slug        識別子
     * @param  string $name        表示名
     * @param  string $description 説明
     */
    private function writeMinimalTheme(
        string $themesDir,
        string $slug,
        string $name,
        string $description,
    ): void {
        $themeDir = $themesDir.DIRECTORY_SEPARATOR.$slug;
        mkdir($themeDir, 0777, true);
        file_put_contents(
            $themeDir.DIRECTORY_SEPARATOR.'theme.meta.ts',
            sprintf(
                "export const meta = { name: '%s', description: '%s', version: '1.0.0' };",
                $name,
                $description,
            ),
        );
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'index.ts', 'export {}');
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'layout.tsx', 'export {}');
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'tokens.css', '/* tokens */');
    }
}
