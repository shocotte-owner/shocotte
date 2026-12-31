<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\SiteInitialize\Services\SiteInitializeThemeCleanupService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;
use ZipArchive;

/**
 * サイト初期化の追加テーマ削除・バックアップ同梱
 */
final class SiteInitializeThemeCleanupServiceTest extends TestCase
{
    use RefreshDatabase;

    /** default / journal / _shared は残し、それ以外を列挙する */
    #[Test]
    public function test_list_removable_excludes_builtin_and_shared(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.'/src/themes';
        mkdir($themesDir.'/default', 0777, true);
        mkdir($themesDir.'/journal', 0777, true);
        mkdir($themesDir.'/_shared', 0777, true);
        mkdir($themesDir.'/corp-extra', 0777, true);
        mkdir($themesDir.'/folio-extra', 0777, true);
        file_put_contents($themesDir.'/corp-extra/marker.txt', 'corp');
        config(['shocotte.theme.web_path' => $webPath]);

        $slugs = $this->makeService()->listRemovableSlugs($webPath);

        $this->assertSame(['corp-extra', 'folio-extra'], $slugs);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 削除対象を zip に入れ、ディスクから消し、残す分は残る */
    #[Test]
    public function test_backup_zip_contains_removable_themes_and_remove_keeps_builtin(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.'/src/themes';
        mkdir($themesDir.'/default', 0777, true);
        mkdir($themesDir.'/journal', 0777, true);
        mkdir($themesDir.'/_shared', 0777, true);
        mkdir($themesDir.'/kb041-extra', 0777, true);
        file_put_contents($themesDir.'/default/keep.txt', 'default');
        file_put_contents($themesDir.'/kb041-extra/gone.txt', 'extra');
        $publicExtra = $webPath.'/public/themes/kb041-extra/media';
        mkdir($publicExtra, 0777, true);
        file_put_contents($publicExtra.'/hero.png', 'PNG');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $service = $this->makeService();
        $slugs = $service->listRemovableSlugs($webPath);
        $this->assertSame(['kb041-extra'], $slugs);

        $zipPath = sys_get_temp_dir().'/shocotte-kb041-'.uniqid('', true).'.zip';
        $zip = new ZipArchive;
        $this->assertTrue($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE));
        $service->appendRemovableThemesToZip($zip, $slugs, $webPath);
        $zip->close();

        $zip = new ZipArchive;
        $this->assertTrue($zip->open($zipPath, ZipArchive::RDONLY));
        $this->assertNotFalse($zip->locateName('themes/src/kb041-extra/gone.txt'));
        $this->assertNotFalse($zip->locateName('themes/public/kb041-extra/media/hero.png'));
        $this->assertFalse($zip->locateName('themes/src/default/keep.txt'));
        $zip->close();
        unlink($zipPath);

        $service->removeRemovableThemes($slugs, $webPath);

        $this->assertDirectoryDoesNotExist($themesDir.'/kb041-extra');
        $this->assertDirectoryDoesNotExist($webPath.'/public/themes/kb041-extra');
        $this->assertDirectoryExists($themesDir.'/default');
        $this->assertDirectoryExists($themesDir.'/journal');
        $this->assertDirectoryExists($themesDir.'/_shared');
        $this->assertFileExists($themesDir.'/default/keep.txt');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 残す分だけなら削除は何もしない */
    #[Test]
    public function test_remove_is_noop_when_only_retained_themes_exist(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.'/src/themes';
        mkdir($themesDir.'/default', 0777, true);
        mkdir($themesDir.'/journal', 0777, true);
        mkdir($themesDir.'/_shared', 0777, true);
        file_put_contents($themesDir.'/default/keep.txt', 'ok');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        $service = $this->makeService();
        $this->assertSame([], $service->listRemovableSlugs($webPath));
        $service->removeRemovableThemes([], $webPath);

        $this->assertFileExists($themesDir.'/default/keep.txt');

        LocalDirectory::removeRecursively($webPath);
    }

    /** テスト対象サービスを組み立てる */
    private function makeService(): SiteInitializeThemeCleanupService
    {
        return new SiteInitializeThemeCleanupService(
            app(ThemeTopLayoutArchiveService::class),
            app(ThemeRegistryRegenerateService::class),
        );
    }

    /** 一時 web ツリーを作る */
    private function makeTemporaryWebTree(): string
    {
        $path = sys_get_temp_dir().'/shocotte-site-init-theme-'.uniqid('', true);
        mkdir($path);
        mkdir($path.'/src/themes', 0777, true);
        mkdir($path.'/public/themes', 0777, true);

        return $path;
    }
}
