<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Models\Module;
use App\Support\ModuleKey;
use Illuminate\Support\Facades\File;

/**
 * モジュールのソフト uninstall（展開先削除・installed=false）
 */
final readonly class ModuleUninstallService
{
    /**
     * @param ModuleListReadService             $listRead        一覧読取
     * @param ModuleLangOverlayService          $langOverlays    翻訳オーバーレイ
     * @param ModuleDependencyGuard             $dependencyGuard 逆依存拒否
     * @param ModuleOwnedPermissionPurgeService $permissionPurge モジュール所有権限の削除
     */
    public function __construct(
        private ModuleListReadService $listRead,
        private ModuleLangOverlayService $langOverlays,
        private ModuleDependencyGuard $dependencyGuard,
        private ModuleOwnedPermissionPurgeService $permissionPurge,
    ) {}

    /**
     * 展開先を削除し installed を下げる（archive_path は残す）
     *
     * @param string $key モジュールキー
     *
     * @throws ModuleLifecycleStateConflict 前提状態が不正
     */
    public function uninstall(string $key): AdminModuleEntry
    {
        ModuleKey::assertValid($key);

        $row = Module::query()->find($key);
        if ($row === null) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.notRegistered')],
            ]);
        }

        if (! $row->installed) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.notInstalled')],
            ]);
        }

        if ($row->enabled) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.disableBeforeUninstall')],
            ]);
        }

        $this->dependencyGuard->assertNoInstalledDependents($key);
        $this->permissionPurge->purgeForModule($key);
        $this->langOverlays->retract($key);
        $this->removeExtractedDirectory($key);

        $row->installed = false;
        $row->enabled = false;
        $row->save();

        return $this->findEntry($key);
    }

    /**
     * app/Modules 配下のモジュールディレクトリを削除する
     *
     * @param string $key モジュールキー
     */
    private function removeExtractedDirectory(string $key): void
    {
        $directory = app_path('Modules/'.ModuleKey::directoryName($key));
        if (is_dir($directory)) {
            File::deleteDirectory($directory);
        }
    }

    /**
     * @param string $key モジュールキー
     *
     * @throws InvalidModuleArchive 行が無い場合
     */
    private function findEntry(string $key): AdminModuleEntry
    {
        foreach ($this->listRead->listAll() as $entry) {
            if ($entry->key === $key) {
                return $entry;
            }
        }

        throw new InvalidModuleArchive([
            'key' => [__('admin.ui.modules.errors.rowMissingAfterUninstall')],
        ]);
    }
}
