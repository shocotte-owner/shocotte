<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Authorization\Services\PermissionCatalogComposer;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Models\Module;
use App\Support\ModuleKey;
use App\Support\ModuleRegistry;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * モジュールの無効化（enabled=false。DB 表は残す）
 */
final readonly class ModuleDisableService
{
    /**
     * @param ModuleListReadService     $listRead        一覧読取
     * @param ModuleRegistry            $registry        無効化直前フック
     * @param ModuleDependencyGuard     $dependencyGuard 逆依存拒否
     * @param PermissionCatalogComposer $catalogComposer 権限カタログ合成
     */
    public function __construct(
        private ModuleListReadService $listRead,
        private ModuleRegistry $registry,
        private ModuleDependencyGuard $dependencyGuard,
        private PermissionCatalogComposer $catalogComposer,
    ) {}

    /**
     * 有効モジュールを無効化する
     *
     * @param string $key モジュールキー
     *
     * @throws ModuleLifecycleStateConflict|Throwable 無効化できない状態
     */
    public function disable(string $key): AdminModuleEntry
    {
        ModuleKey::assertValid($key);

        $row = Module::query()->find($key);
        if ($row === null) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.notRegistered')],
            ]);
        }

        if (! $row->enabled) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.notEnabled')],
            ]);
        }

        $this->dependencyGuard->assertNoEnabledDependents($key);

        return DB::transaction(function () use ($key, $row): AdminModuleEntry {
            $this->registry->runBeforeDisable($key);

            $row->enabled = false;
            $row->save();
            $this->catalogComposer->forgetMemo();

            return $this->findEntry($key);
        });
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
            'key' => [__('admin.ui.modules.errors.rowMissingAfterDisable')],
        ]);
    }
}
