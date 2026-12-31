<?php

declare(strict_types=1);

namespace Tests\Support;

use Illuminate\Support\Facades\File;

/**
 * 実プロセス・生成 CSS 検査用の最小 Web ソースを用意する
 */
final class ThemeBuildFixture
{
    /**
     * Web の検査スクリプトと依存リンクをテスト専用パスへ配置する
     *
     * @param string $source      Web ソース
     * @param string $destination テスト専用の出力先
     */
    public static function create(string $source, string $destination): void
    {
        foreach (['src/themes', 'src/lib', 'scripts/theme-import', 'scripts/theme-registry'] as $directory) {
            File::ensureDirectoryExists($destination.'/'.$directory, 0700);
        }
        foreach (['verify-theme-built-css.ts', 'theme-render-classes.ts', 'theme-render-class-scan.ts', 'theme-render-class-text.ts', 'theme-built-css-class.ts', 'theme-import/extract-cms-html-source.ts', 'theme-registry/builtin-slugs.ts'] as $script) {
            File::copy($source.'/scripts/'.$script, $destination.'/scripts/'.$script);
        }
        File::copy($source.'/src/lib/themeImportSlug.ts', $destination.'/src/lib/themeImportSlug.ts');
        File::copy($source.'/tsconfig.json', $destination.'/tsconfig.json');
        File::copy(base_path('tests/Fixtures/ThemeBuild/build.cjs'), $destination.'/build.cjs');
        symlink($source.'/node_modules', $destination.'/node_modules');
    }
}
