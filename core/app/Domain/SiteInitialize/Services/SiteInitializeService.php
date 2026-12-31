<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Services;

use App\Domain\SiteInitialize\Dto\SiteInitializeBackupInfo;
use App\Domain\SiteInitialize\Exceptions\SiteInitializeNotAllowed;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeRegistryRegenerationFailed;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * サイト初期化（migrate:fresh --seed 相当＋追加テーマ削除）
 */
final class SiteInitializeService
{
    /**
     * @param SiteInitializeBackupService       $backups      バックアップ
     * @param SiteInitializeThemeCleanupService $themeCleanup 追加テーマ削除
     */
    public function __construct(
        private SiteInitializeBackupService $backups,
        private SiteInitializeThemeCleanupService $themeCleanup,
    ) {}

    /**
     * 初期化を実行する
     *
     * @param boolean $withBackup 実行前にバックアップ zip を作るか
     * @return SiteInitializeBackupInfo|null 作成したバックアップ（なしなら null）
     *
     * @throws SiteInitializeNotAllowed 本番で初期化が禁止されている場合
     * @throws RuntimeException マイグレーション・シード・テーマ掃除に失敗した場合
     */
    public function run(bool $withBackup): ?SiteInitializeBackupInfo
    {
        $this->assertAllowed();

        // バックアップ＋migrate:fresh は時間がかかりうる
        if (function_exists('set_time_limit')) {
            set_time_limit(300);
        }

        $removableThemes = $this->themeCleanup->listRemovableSlugs();

        $backup = null;
        if ($withBackup) {
            $backup = $this->backups->createBackupZip($removableThemes);
        }

        $this->clearPublicMediaUploads();

        try {
            $this->themeCleanup->removeRemovableThemes($removableThemes);
        } catch (RegisteredThemeRegistryRegenerationFailed $exception) {
            report($exception);
            throw new RuntimeException(
                __('admin.errors.site_initialize_theme_registry_failed'),
                0,
                $exception,
            );
        }

        $exitCode = Artisan::call('migrate:fresh', [
            '--seed' => true,
            '--force' => true,
        ]);

        if ($exitCode !== 0) {
            report(new RuntimeException(
                __('admin.errors.site_initialize_failed').' '.Artisan::output(),
            ));
            throw new RuntimeException(
                __('admin.errors.site_initialize_failed'),
            );
        }

        return $backup;
    }

    /**
     * 本番ガード
     *
     * @throws SiteInitializeNotAllowed 本番で初期化が禁止されている場合.
     */
    public function assertAllowed(): void
    {
        if (! app()->environment('production')) {
            return;
        }

        if ((bool) config('shocotte.site_initialize.allow_in_production', false)) {
            return;
        }

        throw new SiteInitializeNotAllowed(
            __('admin.errors.site_initialize_not_allowed_in_production'),
        );
    }

    /**
     * 公開ディスク上のメディアファイルを掃除（DB 行は migrate:fresh で消える）
     */
    private function clearPublicMediaUploads(): void
    {
        $disk = Storage::disk('public');
        if ($disk->exists('media')) {
            $disk->deleteDirectory('media');
        }
        File::ensureDirectoryExists(storage_path('app/public/media'));
    }
}
