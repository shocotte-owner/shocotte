<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeRegistry\Services\ThemeRegistryService;
use App\Support\LocalDirectory;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** ThemeRegistryService の単体テスト */
final class ThemeRegistryServiceTest extends TestCase
{
    /** 不完全ディレクトリは一覧から除外する */
    #[Test]
    public function test_list_registered_skips_incomplete_theme_directories(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        mkdir($themesDir.DIRECTORY_SEPARATOR.'incomplete', 0777, true);

        $this->writeMinimalTheme($themesDir, 'custom-registry', 'Custom', 'custom desc');
        config(['shocotte.theme.web_path' => $webPath]);

        $service = new ThemeRegistryService;
        $themes = $service->listRegistered();

        $this->assertCount(1, $themes);
        $this->assertSame('custom-registry', $themes[0]->slug);
        $this->assertSame('custom', $themes[0]->origin);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 同梱識別子は origin=builtin になる */
    #[Test]
    public function test_list_registered_marks_builtin_origin(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath]);

        $service = new ThemeRegistryService;
        $themes = $service->listRegistered();

        $this->assertSame('builtin', $themes[0]->origin);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 空の description でも一覧に含める */
    #[Test]
    public function test_list_registered_accepts_empty_description(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'corp', 'Corp', '');
        config(['shocotte.theme.web_path' => $webPath]);

        $service = new ThemeRegistryService;
        $themes = $service->listRegistered();

        $this->assertCount(2, $themes);
        $corp = collect($themes)->firstWhere('slug', 'corp');
        $this->assertNotNull($corp);
        $this->assertSame('', $corp->description);
        $this->assertFalse($corp->coversMember);
        $this->assertFalse($corp->coversEc);
        $this->assertSame('custom', $corp->origin);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 一時 web ツリーを作る */
    private function makeTemporaryWebTree(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-registry-'.uniqid('', true);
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
