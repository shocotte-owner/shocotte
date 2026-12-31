<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Services;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Domain\ThemeRegistry\Dto\RegisteredThemeDeletionResult;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeDeletionForbidden;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeNotFound;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeRegistryRegenerationFailed;
use App\Domain\ThemeRegistry\Exceptions\ThemeRegistryNotConfigured;
use App\Models\Setting;
use App\Support\LocalDirectory;
use App\Support\ThemeImportSlug;
use App\Support\ThemeWebPath;

/**
 * 登録済みテーマの物理削除と registry 再生成
 */
final class ThemeRegistryDeletionService
{
    private const string PROTECTED_SLUG = 'default';

    private const string ACTIVE_THEME_KEY = 'active_theme';

    /**
     * @param  ThemeRegistryService           $registry         テーマ registry 解決
     * @param  ThemeRegistryRegenerateService $regenerate       Theme registry 再生成
     * @param  SettingWriteService            $settingWrite     設定書込
     * @param  ThemeTopLayoutArchiveService   $topLayoutArchive TOP アーカイブ
     */
    public function __construct(
        private readonly ThemeRegistryService $registry,
        private ThemeRegistryRegenerateService $regenerate,
        private readonly SettingWriteService $settingWrite,
        private ThemeTopLayoutArchiveService $topLayoutArchive,
    ) {}

    /**
     * 登録済みテーマを削除する
     *
     * @param  string $slug テーマ識別子
     *
     * @throws ThemeRegistryNotConfigured              Web path is not configured.
     * @throws RegisteredThemeDeletionForbidden        Default theme cannot be deleted.
     * @throws RegisteredThemeNotFound                 Theme does not exist.
     * @throws RegisteredThemeRegistryRegenerationFailed Registry regeneration failed.
     */
    public function delete(string $slug): RegisteredThemeDeletionResult
    {
        ThemeImportSlug::assertValid($slug);

        if ($slug === self::PROTECTED_SLUG) {
            throw new RegisteredThemeDeletionForbidden(
                __('admin.errors.theme_cannot_delete', ['slug' => self::PROTECTED_SLUG]),
            );
        }

        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeRegistryNotConfigured(
                __('admin.errors.web_path_missing'),
            );
        }

        $themePath = $this->registry->resolveRegisteredThemePath($slug);
        if ($themePath === null) {
            throw new RegisteredThemeNotFound(
                __('admin.errors.theme_not_registered', ['slug' => $slug]),
            );
        }

        LocalDirectory::removeRecursively($themePath);

        $publicThemePath = $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
        if (is_dir($publicThemePath)) {
            LocalDirectory::removeRecursively($publicThemePath);
        }

        $this->topLayoutArchive->forget($slug);
        $activeThemeReset = $this->resetActiveThemeIfNeeded($slug);
        if ($activeThemeReset) {
            $this->topLayoutArchive->restoreLive(self::PROTECTED_SLUG);
        }

        [$registryOk] = $this->regenerate->run($webPath);
        if (! $registryOk) {
            throw new RegisteredThemeRegistryRegenerationFailed(
                'Theme registry generation failed after delete. Run theme build from admin settings.',
            );
        }

        return new RegisteredThemeDeletionResult(activeThemeReset: $activeThemeReset);
    }

    /**
     * 削除対象が active_theme なら default に戻す
     *
     * @param  string $slug 削除したテーマ識別子
     */
    private function resetActiveThemeIfNeeded(string $slug): bool
    {
        $setting = Setting::query()->where('key', self::ACTIVE_THEME_KEY)->first();
        $current = $setting === null ? '' : trim((string) $setting->value);
        if ($current !== $slug) {
            return false;
        }

        $this->settingWrite->saveValues([self::ACTIVE_THEME_KEY => self::PROTECTED_SLUG]);

        return true;
    }
}
