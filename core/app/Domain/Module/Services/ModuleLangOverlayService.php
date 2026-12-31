<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Contracts\AdminLangOverlayMerger;
use App\Support\ModuleKey;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Lang;
use RuntimeException;

/**
 * モジュール同梱 lang の翻訳置き場への展開・除去と admin へのマージ
 */
final class ModuleLangOverlayService implements AdminLangOverlayMerger
{
    public const string OVERLAY_DIR = 'module-overlays';

    public const string SOURCE_FILE = 'admin.php';

    /**
     * @param InstalledModuleDiscovery $discovery ディスク上のモジュール一覧
     */
    public function __construct(
        private InstalledModuleDiscovery $discovery,
    ) {}

    /**
     * モジュール内 lang を lang/{locale}/module-overlays/{key}.php へコピーする
     *
     * @param string $key モジュールキー
     */
    public function publishFromModule(string $key): void
    {
        ModuleKey::assertValid($key);

        $sourceRoot = app_path('Modules/'.ModuleKey::directoryName($key).'/lang');
        if (! is_dir($sourceRoot)) {
            return;
        }

        foreach (File::directories($sourceRoot) as $localeDir) {
            $locale = basename($localeDir);
            if (! $this->isValidLocaleDirectoryName($locale)) {
                continue;
            }

            $source = $localeDir.DIRECTORY_SEPARATOR.self::SOURCE_FILE;
            if (! is_file($source)) {
                continue;
            }

            $destDir = lang_path($locale.DIRECTORY_SEPARATOR.self::OVERLAY_DIR);
            $this->ensureOverlayDirectory($destDir);
            File::copy($source, $destDir.DIRECTORY_SEPARATOR.$key.'.php');
        }
    }

    /**
     * 翻訳置き場のオーバーレイを削除する
     *
     * @param string $key モジュールキー
     */
    public function retract(string $key): void
    {
        ModuleKey::assertValid($key);

        $pattern = lang_path('*'.DIRECTORY_SEPARATOR.self::OVERLAY_DIR.DIRECTORY_SEPARATOR.$key.'.php');
        $files = glob($pattern);
        if ($files === false) {
            return;
        }

        foreach ($files as $file) {
            if (is_file($file)) {
                unlink($file);
            }
        }
    }

    /**
     * ディスク上の各モジュール lang を翻訳置き場へ同期する（開発・既インストール向け）
     */
    public function syncFromInstalledModules(): void
    {
        foreach ($this->discovery->listKeys() as $key) {
            $this->publishFromModule($key);
        }
    }

    /**
     * 指定 locale の admin グループへ展開済みオーバーレイを載せる
     *
     * @param string $locale 適用 locale
     */
    public function mergeIntoAdmin(string $locale): void
    {
        $pattern = lang_path($locale.DIRECTORY_SEPARATOR.self::OVERLAY_DIR.DIRECTORY_SEPARATOR.'*.php');
        $files = glob($pattern);
        if ($files === false) {
            return;
        }

        sort($files);

        foreach ($files as $file) {
            if (! is_file($file)) {
                continue;
            }

            $overlay = require $file;
            if (! is_array($overlay) || $overlay === []) {
                continue;
            }

            Lang::addLines(Arr::dot(['admin' => $overlay]), $locale);
        }
    }

    /**
     * 翻訳置き場のディレクトリを作る
     *
     * `artisan serve` と seed の `artisan` が同時に起動すると、同じディレクトリを
     * 二重に作る。後から mkdir した側は File exists になるので、できていれば成功とする。
     *
     * @param string $destDir 配置先ディレクトリ
     */
    private function ensureOverlayDirectory(string $destDir): void
    {
        if (is_dir($destDir)) {
            return;
        }

        if (@mkdir($destDir, 0755, true)) {
            return;
        }

        clearstatcache(true, $destDir);
        if (is_dir($destDir)) {
            return;
        }

        throw new RuntimeException(__('admin.errors.module_lang_dest_failed', ['dir' => $destDir]));
    }

    /**
     * オーバーレイ用 locale ディレクトリ名として妥当か
     *
     * @param string $locale ディレクトリ名
     */
    private function isValidLocaleDirectoryName(string $locale): bool
    {
        return $locale !== ''
            && (bool) preg_match('/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/', $locale);
    }
}
