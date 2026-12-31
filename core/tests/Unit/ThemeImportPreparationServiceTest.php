<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportPreparationService;
use App\Support\LocalDirectory;
use InvalidArgumentException;
use RuntimeException;
use Tests\TestCase;

/**
 * 取込候補の前提条件と既存パスの保全
 */
final class ThemeImportPreparationServiceTest extends TestCase
{
    private string $webPath;

    /** テスト専用の既存ソースを作る */
    protected function setUp(): void
    {
        parent::setUp();
        $this->webPath = sys_get_temp_dir().'/shocotte-import-precondition-'.uniqid('', true);
        mkdir($this->webPath, 0700);
        config(['shocotte.theme.web_path' => $this->webPath]);
    }

    /** このテストのディレクトリだけを破棄する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /** 探索・予約 slug はファイル操作より前に拒否する */
    public function test_rejects_invalid_slugs_without_creating_a_workspace(): void
    {
        foreach (['../outside', '_shared', ''] as $slug) {
            try {
                $this->app->make(ThemeImportPreparationService::class)->prepare($slug, '/unused');
                self::fail('An invalid slug was accepted.');
            } catch (InvalidArgumentException) {
                self::assertDirectoryDoesNotExist($this->webPath.'/.tmp');
            }
        }
    }

    /** 既存のテーマ・公開用パスは種類を問わず上書きしない */
    public function test_rejects_existing_source_and_public_paths_without_modifying_them(): void
    {
        foreach (['src/themes', 'public/themes'] as $directory) {
            mkdir($this->webPath.'/'.$directory, 0700, true);
            $path = $this->webPath.'/'.$directory.'/existing';
            file_put_contents($path, 'existing content');
            try {
                $this->app->make(ThemeImportPreparationService::class)->prepare('existing', '/unused');
                self::fail('An existing path was accepted.');
            } catch (RuntimeException) {
                self::assertSame('existing content', file_get_contents($path));
                self::assertDirectoryDoesNotExist($this->webPath.'/.tmp');
            }
            unlink($path);
        }
    }

    /** 存在しないリンク先でも既存 slug の予約を無視しない */
    public function test_rejects_a_broken_existing_theme_link(): void
    {
        mkdir($this->webPath.'/src/themes', 0700, true);
        $path = $this->webPath.'/src/themes/existing';
        symlink($this->webPath.'/missing', $path);
        try {
            $this->app->make(ThemeImportPreparationService::class)->prepare('existing', '/unused');
            self::fail('An existing theme link was accepted.');
        } catch (RuntimeException) {
            self::assertTrue(is_link($path));
            self::assertDirectoryDoesNotExist($this->webPath.'/.tmp');
        }
    }
}
