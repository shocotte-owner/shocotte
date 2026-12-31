<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Authorization\Services\PermissionCatalogComposer;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Dto\ModuleManifest;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleEnableFailed;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Models\Module;
use App\Support\ModuleKey;
use App\Support\ModuleRegistry;
use Illuminate\Support\Facades\Artisan;
use Throwable;

/**
 * モジュールの有効化（migrate + seed + enabled=true）
 */
final readonly class ModuleEnableService
{
    /**
     * @param ModuleArchivePathResolver      $paths           パス解決
     * @param ModuleManifestValidator        $manifests       Manifest 検証
     * @param ModuleProviderBootstrapService $bootstrap       Provider 登録
     * @param ModuleListReadService          $listRead        一覧読取
     * @param ModuleRegistry                 $registry        モジュールシーダ登録
     * @param PermissionCatalogComposer      $catalogComposer 権限カタログ合成
     */
    public function __construct(
        private ModuleArchivePathResolver $paths,
        private ModuleManifestValidator $manifests,
        private ModuleProviderBootstrapService $bootstrap,
        private ModuleListReadService $listRead,
        private ModuleRegistry $registry,
        private PermissionCatalogComposer $catalogComposer,
    ) {}

    /**
     * インストール済みモジュールを有効化する
     *
     * @param string $key モジュールキー
     *
     * @throws ModuleLifecycleStateConflict 前提状態が不正
     * @throws InvalidModuleArchive         Manifest 取得失敗
     * @throws ModuleEnableFailed           Migrate または seed 失敗
     */
    public function enable(string $key): AdminModuleEntry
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
                'key' => [__('admin.ui.modules.errors.mustInstallBeforeEnable')],
            ]);
        }

        if ($row->enabled) {
            throw new ModuleLifecycleStateConflict([
                'key' => [__('admin.ui.modules.errors.alreadyEnabled')],
            ]);
        }

        $manifest = $this->readManifestForRow($key, $row->archive_path);
        $this->assertDependenciesEnabled($manifest->dependencies);

        $this->bootstrap->register($key);
        $this->runMigrations($key);

        // 合成カタログがこのモジュールを含めるよう、seed 前に enabled を立てる
        $row->enabled = true;
        $row->save();
        $this->catalogComposer->forgetMemo();

        try {
            $this->runModuleSeeders();
        } catch (ModuleEnableFailed $failed) {
            $row->enabled = false;
            $row->save();
            $this->catalogComposer->forgetMemo();

            throw $failed;
        }

        return $this->findEntry($key);
    }

    /**
     * @param list<string> $dependencies 依存モジュールキー
     *
     * @throws ModuleLifecycleStateConflict 依存が未満足
     */
    private function assertDependenciesEnabled(array $dependencies): void
    {
        foreach ($dependencies as $dependency) {
            $depRow = Module::query()->find($dependency);
            if ($depRow === null || ! $depRow->installed || ! $depRow->enabled) {
                throw new ModuleLifecycleStateConflict([
                    'dependencies' => [__('admin.ui.modules.errors.dependencyNotEnabled', [
                        'module' => $dependency,
                    ])],
                ]);
            }
        }
    }

    /**
     * @param string      $key         モジュールキー
     * @param string|null $archivePath DB の archive_path
     *
     * @throws InvalidModuleArchive Manifest が読めない場合
     */
    private function readManifestForRow(string $key, ?string $archivePath): ModuleManifest
    {
        $zipPath = $this->paths->resolveArchiveAbsolutePath($key, $archivePath);
        if ($zipPath === null) {
            throw new InvalidModuleArchive([
                'archivePath' => [__('admin.ui.modules.errors.archiveUnavailableForManifest')],
            ]);
        }

        return $this->manifests->readFromZip($zipPath);
    }

    /**
     * @param string $key モジュールキー
     *
     * @throws ModuleEnableFailed Migrate 失敗時
     */
    private function runMigrations(string $key): void
    {
        $directory = ModuleKey::directoryName($key);
        $relativePath = 'app/Modules/'.$directory.'/Database/Migrations';
        $absolutePath = base_path($relativePath);

        if (! is_dir($absolutePath)) {
            return;
        }

        try {
            $exitCode = Artisan::call('migrate', [
                '--path' => $relativePath,
                '--force' => true,
            ]);
        } catch (Throwable $throwable) {
            throw new ModuleEnableFailed([
                'migrate' => [__('admin.ui.modules.errors.migrationFailedDetail', [
                    'detail' => $throwable->getMessage(),
                ])],
            ]);
        }

        if ($exitCode !== 0) {
            throw new ModuleEnableFailed([
                'migrate' => [__('admin.ui.modules.errors.migrationFailed')],
            ]);
        }
    }

    /**
     * @throws ModuleEnableFailed Seed 失敗時
     */
    private function runModuleSeeders(): void
    {
        foreach ($this->registry->seeders() as $seederClass) {
            try {
                $exitCode = Artisan::call('db:seed', [
                    '--class' => $seederClass,
                    '--force' => true,
                ]);
            } catch (Throwable $throwable) {
                throw new ModuleEnableFailed([
                    'seed' => [__('admin.ui.modules.errors.seederFailedDetail', [
                        'detail' => $throwable->getMessage(),
                    ])],
                ]);
            }

            if ($exitCode !== 0) {
                throw new ModuleEnableFailed([
                    'seed' => [__('admin.ui.modules.errors.seederFailed', [
                        'class' => $seederClass,
                    ])],
                ]);
            }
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
            'key' => [__('admin.ui.modules.errors.rowMissingAfterEnable')],
        ]);
    }
}
