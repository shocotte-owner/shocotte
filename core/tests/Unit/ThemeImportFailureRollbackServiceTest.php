<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportFailureRollbackService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Models\ThemeTopLayoutArchive;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** テーマ取込失敗ロールバック */
final class ThemeImportFailureRollbackServiceTest extends TestCase
{
    use RefreshDatabase;

    /** テーマ dir・アーカイブ・一時 dir を取り消す */
    public function test_rollback_removes_theme_directory_archive_and_temp_dir(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $tempDir = $this->makeTemporaryWebDirectory();
        $slug = 'e2e-rollback';

        $themeDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
        mkdir($themeDir, 0777, true);
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'marker.txt', 'x');

        ThemeTopLayoutArchive::query()->create([
            'theme_slug' => $slug,
            'payload' => [
                'top_sections' => '[]',
                'top_page_display' => 'sections',
                'top_page_slug' => '',
                'top_meta_title' => '',
                'top_meta_description' => '',
            ],
        ]);

        config(['shocotte.theme.import_registry_command' => 'true']);

        $service = new ThemeImportFailureRollbackService(
            new ThemeRegistryRegenerateService,
            app(ThemeTopLayoutArchiveService::class),
        );

        $service->rollback($webPath, $slug, $tempDir);

        self::assertDirectoryDoesNotExist($themeDir);
        self::assertDirectoryDoesNotExist($tempDir);
        self::assertNull(app(ThemeTopLayoutArchiveService::class)->find($slug));

        LocalDirectory::removeRecursively($webPath);
    }

    /** 存在しない slug でも例外にしない */
    public function test_rollback_is_safe_when_artifacts_are_missing(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.import_registry_command' => 'true']);

        $service = new ThemeImportFailureRollbackService(
            new ThemeRegistryRegenerateService,
            app(ThemeTopLayoutArchiveService::class),
        );

        $service->rollback($webPath, 'e2e-missing', null);

        self::assertDirectoryExists($webPath);

        LocalDirectory::removeRecursively($webPath);
    }

    /** テスト用 web ディレクトリ */
    private function makeTemporaryWebDirectory(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-rollback-'.uniqid('', true);
        mkdir($path);

        return $path;
    }
}
