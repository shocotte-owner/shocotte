<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Models\Module;
use Illuminate\Support\Facades\File;

/**
 * テーマデモのモジュール切替を検証するための modules 行を作る
 */
trait InstallsThemeDemoModuleRow
{
    /**
     * テーマデモのモジュール切替を検証するための行を作る
     *
     * @param string  $key         モジュールキー
     * @param boolean $enabled     初期の有効状態
     * @param boolean $withArchive 有効化に必要な zip を置くか
     */
    protected function installThemeDemoModuleRow(
        string $key,
        bool $enabled,
        bool $withArchive = false,
    ): void {
        $archivePath = null;
        if ($withArchive) {
            $zipPath = ModuleZipFactory::manifestOnlyZip($key, '1.0.0', []);
            $archivePath = 'modules/'.$key.'-theme-demo-test.zip';
            $absolute = storage_path('app/'.$archivePath);
            File::ensureDirectoryExists(dirname($absolute));
            File::copy($zipPath, $absolute);
            File::delete($zipPath);
        }

        Module::query()->updateOrCreate(
            ['key' => $key],
            [
                'bundled' => true,
                'installed' => true,
                'enabled' => $enabled,
                'archive_path' => $archivePath,
                'version' => '1.0.0',
            ],
        );
    }
}
