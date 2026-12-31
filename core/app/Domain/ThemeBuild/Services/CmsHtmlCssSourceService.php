<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Enums\TopSectionsSettingKey;
use App\Support\ThemeWebPath;

/**
 * 公開 CSS 用に、今の TOP 管理 HTML をテーマ契約とは別のファイルへ書く
 */
final readonly class CmsHtmlCssSourceService
{
    private const string SOURCE_FILE_NAME = 'cms-live-top-source.ts';

    private const string SLUG_PATTERN = '/^[a-z][a-z0-9-]*$/';

    /**
     * @param  SettingReadService $settings    設定読取
     * @param  TopSectionsService $topSections TOP セクション解析
     */
    public function __construct(
        private SettingReadService $settings,
        private TopSectionsService $topSections,
    ) {}

    /**
     * 今の TOP 管理 HTML を有効テーマの cms-live-top-source.ts に書く
     *
     * cms-html-source.ts は取込契約なので変更しない。管理 HTML が空ならライブファイルだけ消す
     *
     * @throws ThemeBuildNotConfigured Web パスが無い.
     */
    public function syncFromCurrentSettings(): void
    {
        $slug = trim((string) $this->settings->value('active_theme', 'default'));
        if ($slug === '' || preg_match(self::SLUG_PATTERN, $slug) !== 1) {
            return;
        }

        $html = $this->currentTopHtml();
        if ($html === '') {
            $this->remove($slug);

            return;
        }

        $this->write($slug, $html);
    }

    /**
     * テーマディレクトリへ、管理 HTML だけの CSS スキャン用モジュールを書く
     *
     * @param  string $slug テーマ slug
     * @param  string $html スキャンする HTML
     *
     * @throws ThemeBuildNotConfigured Web パスが無い.
     */
    public function write(string $slug, string $html): void
    {
        $themeDir = $this->themeDirectory($slug);
        if ($themeDir === null) {
            return;
        }

        file_put_contents(
            $themeDir.DIRECTORY_SEPARATOR.self::SOURCE_FILE_NAME,
            $this->toSourceModule($html),
        );
    }

    /**
     * 空の管理 HTML で残ったライブファイルを消す
     *
     * Web パスが無いとき、書く対象が無いので何もしない
     *
     * @param string $slug テーマ slug
     */
    private function remove(string $slug): void
    {
        if (ThemeWebPath::resolve() === '') {
            return;
        }

        $themeDir = $this->themeDirectory($slug);
        if ($themeDir === null) {
            return;
        }

        $path = $themeDir.DIRECTORY_SEPARATOR.self::SOURCE_FILE_NAME;
        if (is_file($path)) {
            unlink($path);
        }
    }

    /**
     * 存在するテーマディレクトリを返す。フォルダが無いときは作らない
     *
     * @param string $slug テーマ slug
     *
     * @throws ThemeBuildNotConfigured Web パスが無い.
     */
    private function themeDirectory(string $slug): ?string
    {
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '') {
            throw new ThemeBuildNotConfigured('ui.settings.themeBuild.webPathMissing');
        }

        $themeDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'
            .DIRECTORY_SEPARATOR.$slug;
        if (! is_dir($themeDir)) {
            return null;
        }

        return $themeDir;
    }

    /**
     * class 属性をそのまま残す TS モジュールにする
     *
     * @param  string $html スキャンする HTML
     */
    private function toSourceModule(string $html): string
    {
        return <<<TS
/**
 * 管理画面の TOP HTML の class を公開 CSS に載せる。描画しない
 */
export const cmsLiveTopSource = `{$this->escapeTemplate($html)}`;

TS;
    }

    /**
     * テンプレートリテラルへ埋め込めるよう HTML をエスケープする
     *
     * @param string $html スキャンする HTML
     */
    private function escapeTemplate(string $html): string
    {
        return str_replace(
            ['\\', '`', '${'],
            ['\\\\', '\\`', '\\${'],
            $html,
        );
    }

    /**
     * 保存済み TOP html セクションの本文を連結する
     */
    private function currentTopHtml(): string
    {
        $json = $this->settings->value(TopSectionsSettingKey::Sections->value, '[]');

        return implode("\n", $this->topSections->htmlBodiesAllLocales($json));
    }
}
