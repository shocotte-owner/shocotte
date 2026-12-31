<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Services\ModuleDirectoryReplacer;
use Illuminate\Filesystem\Filesystem;
use Mockery;
use Tests\TestCase;

/**
 * モジュールディレクトリ退避付き置換
 */
final class ModuleDirectoryReplacerTest extends TestCase
{
    private string $workspace = '';

    /**
     * 作業ディレクトリを用意する
     */
    protected function setUp(): void
    {
        parent::setUp();

        $this->workspace = storage_path('app/testing-module-directory-replacer/'.uniqid('ws-', true));
        (new Filesystem)->ensureDirectoryExists($this->workspace);
    }

    /**
     * 作業ディレクトリと退避残骸を消す
     */
    protected function tearDown(): void
    {
        $files = new Filesystem;
        if ($this->workspace !== '' && is_dir($this->workspace)) {
            $files->deleteDirectory($this->workspace);
        }

        $backupRoot = storage_path('app/module-install-backup');
        if (is_dir($backupRoot)) {
            $files->deleteDirectory($backupRoot);
        }

        parent::tearDown();
    }

    /** 既存が無いとき新しいディレクトリが所定位置に置かれる */
    public function test_replace_without_existing_places_source(): void
    {
        $files = new Filesystem;
        $source = $this->workspace.'/source/DemoMod';
        $target = $this->workspace.'/Modules/DemoMod';
        $files->ensureDirectoryExists($source);
        $files->put($source.'/marker.txt', 'new');

        $backup = (new ModuleDirectoryReplacer($files))->replace($source, $target);

        $this->assertNull($backup);
        $this->assertDirectoryExists($target);
        $this->assertSame('new', $files->get($target.'/marker.txt'));
        $this->assertDirectoryDoesNotExist($source);
        $this->assertNoBackups();
    }

    /** rename できないときはコピーして元を消す */
    public function test_replace_copies_when_rename_fails(): void
    {
        $files = new class extends Filesystem
        {
            // phpcs:disable Squiz.Commenting.FunctionComment.Missing -- 親 Filesystem::moveDirectory は型のない署名
            public function moveDirectory($from, $to, $overwrite = false): bool
            {
                return false;
            }
            // phpcs:enable
        };
        $source = $this->workspace.'/source/DemoMod';
        $target = $this->workspace.'/Modules/DemoMod';
        $files->ensureDirectoryExists($source);
        $files->ensureDirectoryExists($target);
        $files->put($source.'/marker.txt', 'new');
        $files->put($target.'/marker.txt', 'old');

        $backup = (new ModuleDirectoryReplacer($files))->replace($source, $target);

        $this->assertNotNull($backup);
        $this->assertSame('new', $files->get($target.'/marker.txt'));
        $this->assertSame('old', $files->get($backup.'/marker.txt'));
        $this->assertDirectoryDoesNotExist($source);
    }

    /** 既存があるとき新内容になり、退避は discard まで残る */
    public function test_replace_keeps_backup_until_discard(): void
    {
        $files = new Filesystem;
        $source = $this->workspace.'/source/DemoMod';
        $target = $this->workspace.'/Modules/DemoMod';
        $files->ensureDirectoryExists($source);
        $files->ensureDirectoryExists($target);
        $files->put($source.'/marker.txt', 'new');
        $files->put($target.'/marker.txt', 'old');

        $replacer = new ModuleDirectoryReplacer($files);
        $backup = $replacer->replace($source, $target);

        $this->assertNotNull($backup);
        $this->assertDirectoryExists($backup);
        $this->assertSame('old', $files->get($backup.'/marker.txt'));
        $this->assertSame('new', $files->get($target.'/marker.txt'));
        $this->assertDirectoryDoesNotExist($source);

        $replacer->discardBackup($backup);

        $this->assertDirectoryDoesNotExist($backup);
        $this->assertNoBackups();
    }

    /** 退避を戻すと置換先は旧内容になる */
    public function test_restore_puts_previous_directory_back(): void
    {
        $files = new Filesystem;
        $source = $this->workspace.'/source/DemoMod';
        $target = $this->workspace.'/Modules/DemoMod';
        $files->ensureDirectoryExists($source);
        $files->ensureDirectoryExists($target);
        $files->put($source.'/marker.txt', 'new');
        $files->put($target.'/marker.txt', 'old');

        $replacer = new ModuleDirectoryReplacer($files);
        $backup = $replacer->replace($source, $target);
        $replacer->restore($backup, $target);

        $this->assertSame('old', $files->get($target.'/marker.txt'));
        $this->assertDirectoryDoesNotExist($source);
        $this->assertNoBackups();
    }

    /** 既存が無かった置換の失敗では新しいディレクトリを消す */
    public function test_restore_without_backup_removes_new_directory(): void
    {
        $files = new Filesystem;
        $target = $this->workspace.'/Modules/DemoMod';
        $files->ensureDirectoryExists($target);
        $files->put($target.'/marker.txt', 'new');

        (new ModuleDirectoryReplacer($files))->restore(null, $target);

        $this->assertDirectoryDoesNotExist($target);
    }

    /** 配置に失敗したとき既存ディレクトリが残る */
    public function test_replace_restores_existing_when_place_fails(): void
    {
        $real = new Filesystem;
        $moves = 0;
        $files = Mockery::mock(Filesystem::class)->makePartial();
        $files->shouldReceive('moveDirectory')
            ->andReturnUsing(function (string $from, string $to, bool $overwrite = false) use (&$moves, $real): bool {
                $moves++;
                if ($moves === 2) {
                    return false;
                }

                return $real->moveDirectory($from, $to, $overwrite);
            });
        $files->shouldReceive('copyDirectory')->andReturn(false);

        $source = $this->workspace.'/source/DemoMod';
        $target = $this->workspace.'/Modules/DemoMod';
        $real->ensureDirectoryExists($source);
        $real->ensureDirectoryExists($target);
        $real->put($source.'/marker.txt', 'new');
        $real->put($target.'/marker.txt', 'old');

        try {
            (new ModuleDirectoryReplacer($files))->replace($source, $target);
            $this->fail('Expected InvalidModuleArchive was not thrown.');
        } catch (InvalidModuleArchive $exception) {
            $this->assertArrayHasKey('file', $exception->errors);
        }

        $this->assertDirectoryExists($target);
        $this->assertSame('old', $real->get($target.'/marker.txt'));
        $this->assertNoBackups();
    }

    /**
     * 退避ディレクトリが残っていないこと
     */
    private function assertNoBackups(): void
    {
        $backupRoot = storage_path('app/module-install-backup');
        if (! is_dir($backupRoot)) {
            $this->assertDirectoryDoesNotExist($backupRoot);

            return;
        }

        $leftovers = array_values(array_filter(
            scandir($backupRoot) ?: [],
            static fn (string $name): bool => ! in_array($name, ['.', '..'], true),
        ));
        $this->assertSame([], $leftovers);
    }
}
