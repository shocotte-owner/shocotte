<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeBuild\Services\CmsHtmlCssSourceService;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 管理 HTML をテーマ CSS ソースへ書く
 */
final class CmsHtmlCssSourceServiceTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 管理 HTML の class は cms-live-top-source.ts に書き、契約ファイルは作らない */
    public function test_sync_writes_top_html_classes_into_live_source(): void
    {
        $webPath = sys_get_temp_dir().'/shocotte-cms-html-source-'.uniqid('', true);
        mkdir($webPath.'/src/themes/corp', 0775, true);
        config(['shocotte.theme.web_path' => $webPath]);

        $bodyHtml = '<section class="-mt-8 shadow-xl bg-gradient-to-br from-slate-900">hero `code` ${name}</section>';
        $this->app->make(SettingWriteService::class)->saveValues([
            'active_theme' => 'corp',
            'top_sections' => json_encode([
                [
                    'id' => 'html-1',
                    'type' => 'html',
                    'bodyHtml' => $bodyHtml,
                ],
            ], JSON_THROW_ON_ERROR),
        ]);

        $this->app->make(CmsHtmlCssSourceService::class)->syncFromCurrentSettings();

        $source = file_get_contents(
            $webPath.'/src/themes/corp/cms-live-top-source.ts',
        );
        self::assertIsString($source);
        self::assertStringContainsString('from-slate-900', $source);
        self::assertStringContainsString('-mt-8', $source);
        self::assertStringContainsString('shadow-xl', $source);
        self::assertStringContainsString('class="-mt-8 shadow-xl', $source);
        self::assertStringNotContainsString('class=\\"', $source);
        self::assertStringContainsString('export const cmsLiveTopSource', $source);
        self::assertStringContainsString('\\`code\\`', $source);
        self::assertStringContainsString('\\${name}', $source);
        self::assertFileDoesNotExist($webPath.'/src/themes/corp/cms-html-source.ts');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 反映は cms-html-source.ts を変えず、ライブファイルは今の TOP だけにする */
    public function test_sync_keeps_theme_contract_and_replaces_live_top_html(): void
    {
        $webPath = sys_get_temp_dir().'/shocotte-cms-html-source-'.uniqid('', true);
        $themeDir = $webPath.'/src/themes/shocotte';
        mkdir($themeDir, 0775, true);
        $contract = "export const cmsHtmlSource = `<div class=\"lg:col-span-9\"></div>`;\n";
        file_put_contents($themeDir.'/cms-html-source.ts', $contract);
        config(['shocotte.theme.web_path' => $webPath]);
        $this->app->make(SettingWriteService::class)->saveValues([
            'active_theme' => 'shocotte',
            'top_sections' => json_encode([
                [
                    'id' => 'html-1',
                    'type' => 'html',
                    'bodyHtml' => '<section class="old-top">old</section>',
                ],
            ], JSON_THROW_ON_ERROR),
        ]);
        $service = $this->app->make(CmsHtmlCssSourceService::class);
        $service->syncFromCurrentSettings();

        $this->app->make(SettingWriteService::class)->saveValues([
            'top_sections' => json_encode([
                [
                    'id' => 'html-1',
                    'type' => 'html',
                    'bodyHtml' => '<section class="-mt-8">hero</section>',
                ],
            ], JSON_THROW_ON_ERROR),
        ]);
        $service->syncFromCurrentSettings();

        self::assertSame($contract, file_get_contents($themeDir.'/cms-html-source.ts'));
        $live = file_get_contents($themeDir.'/cms-live-top-source.ts');
        self::assertIsString($live);
        self::assertStringContainsString('-mt-8', $live);
        self::assertStringNotContainsString('old-top', $live);
        self::assertStringNotContainsString('lg:col-span-9', $live);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 管理 HTML が空なら契約ファイルを残し、ライブファイルだけ消す */
    public function test_sync_removes_live_top_when_html_is_empty(): void
    {
        $webPath = sys_get_temp_dir().'/shocotte-cms-html-source-'.uniqid('', true);
        $themeDir = $webPath.'/src/themes/default';
        mkdir($themeDir, 0775, true);
        $contract = 'export const cmsHtmlSource = "keep";';
        file_put_contents($themeDir.'/cms-html-source.ts', $contract);
        file_put_contents(
            $themeDir.'/cms-live-top-source.ts',
            "export const cmsLiveTopSource = `<section class=\"old-top\"></section>`;\n",
        );
        config(['shocotte.theme.web_path' => $webPath]);

        $this->app->make(CmsHtmlCssSourceService::class)->syncFromCurrentSettings();

        self::assertSame($contract, file_get_contents($themeDir.'/cms-html-source.ts'));
        self::assertFileDoesNotExist($themeDir.'/cms-live-top-source.ts');

        LocalDirectory::removeRecursively($webPath);
    }

    /** テーマフォルダが無いときは作らない（削除後の反映で復活させない） */
    public function test_sync_does_not_create_missing_theme_directory(): void
    {
        $webPath = sys_get_temp_dir().'/shocotte-cms-html-source-'.uniqid('', true);
        mkdir($webPath);
        config(['shocotte.theme.web_path' => $webPath]);

        $this->app->make(SettingWriteService::class)->saveValues([
            'active_theme' => 'corp',
            'top_sections' => json_encode([
                [
                    'id' => 'html-1',
                    'type' => 'html',
                    'bodyHtml' => '<section class="-mt-8">x</section>',
                ],
            ], JSON_THROW_ON_ERROR),
        ]);

        $this->app->make(CmsHtmlCssSourceService::class)->syncFromCurrentSettings();

        self::assertDirectoryDoesNotExist($webPath.'/src/themes/corp');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 主言語以外の class も反映時の CSS 走査用ソースへ残す */
    public function test_sync_includes_every_locale_without_evaluating_body_text(): void
    {
        $webPath = sys_get_temp_dir().'/shocotte-cms-html-source-'.uniqid('', true);
        mkdir($webPath.'/src/themes/default', 0775, true);
        config(['shocotte.theme.web_path' => $webPath]);
        $this->app->make(SettingWriteService::class)->saveValues([
            'top_sections' => json_encode([
                ['id' => 'a', 'type' => 'html', 'bodyHtml' => [
                    'ja' => '<p class="flex">`code` ${name}</p>',
                    'en' => '<p class="md:grid">English</p>',
                ]],
            ], JSON_THROW_ON_ERROR),
        ]);

        try {
            $this->app->make(CmsHtmlCssSourceService::class)->syncFromCurrentSettings();
            $source = file_get_contents($webPath.'/src/themes/default/cms-live-top-source.ts');
            self::assertIsString($source);
            self::assertStringContainsString('class="flex"', $source);
            self::assertStringContainsString('class="md:grid"', $source);
            self::assertStringContainsString('\\`code\\` \\${name}', $source);
        } finally {
            LocalDirectory::removeRecursively($webPath);
        }
    }
}
