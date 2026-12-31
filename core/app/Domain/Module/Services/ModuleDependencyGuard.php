<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\ModuleManifest;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleInstallStateConflict;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Models\Module;

/**
 * manifest dependencies の install／disable／uninstall 充足判定
 */
final readonly class ModuleDependencyGuard
{
    /**
     * @param ModuleArchivePathResolver $paths     アーカイブパス
     * @param ModuleManifestValidator   $manifests Manifest 読取
     */
    public function __construct(
        private ModuleArchivePathResolver $paths,
        private ModuleManifestValidator $manifests,
    ) {}

    /**
     * 依存モジュールが installed であることを要求する（enable は問わない）
     *
     * @param list<string> $dependencies 依存キー
     *
     * @throws ModuleInstallStateConflict 依存が未 install
     */
    public function assertDependenciesInstalled(array $dependencies): void
    {
        foreach ($dependencies as $dependency) {
            $depRow = Module::query()->find($dependency);
            if ($depRow === null || ! $depRow->installed) {
                throw new ModuleInstallStateConflict([
                    'dependencies' => [__('admin.ui.modules.errors.dependencyNotInstalled', [
                        'module' => $dependency,
                    ])],
                ]);
            }
        }
    }

    /**
     * 有効な依存元があるとき、依存先の disable を拒否する
     *
     * @param string $key 無効化しようとしているモジュールキー
     *
     * @throws ModuleLifecycleStateConflict 有効な依存元がある
     */
    public function assertNoEnabledDependents(string $key): void
    {
        $dependents = $this->dependentKeys($key, requireEnabled: true);
        if ($dependents === []) {
            return;
        }

        throw new ModuleLifecycleStateConflict([
            'dependencies' => [
                __('admin.ui.modules.errors.requiredByEnabled', [
                    'modules' => implode(', ', $dependents),
                ]),
            ],
        ]);
    }

    /**
     * installed な依存元があるとき、依存先の uninstall を拒否する
     *
     * @param string $key Uninstall しようとしているモジュールキー
     *
     * @throws ModuleLifecycleStateConflict Installed な依存元があるとき
     */
    public function assertNoInstalledDependents(string $key): void
    {
        $dependents = $this->dependentKeys($key, requireEnabled: false);
        if ($dependents === []) {
            return;
        }

        throw new ModuleLifecycleStateConflict([
            'dependencies' => [
                __('admin.ui.modules.errors.requiredByInstalled', [
                    'modules' => implode(', ', $dependents),
                ]),
            ],
        ]);
    }

    /**
     * @param string  $key            依存先キー
     * @param boolean $requireEnabled True なら依存元が enabled のものだけ
     * @return list<string>
     */
    private function dependentKeys(string $key, bool $requireEnabled): array
    {
        $query = Module::query()
            ->where('installed', true)
            ->where('key', '!=', $key);

        if ($requireEnabled) {
            $query->where('enabled', true);
        }

        $dependents = [];
        foreach ($query->get() as $row) {
            $manifest = $this->tryReadManifest($row->key, $row->archive_path);
            if ($manifest === null) {
                continue;
            }

            if (in_array($key, $manifest->dependencies, true)) {
                $dependents[] = $row->key;
            }
        }

        sort($dependents);

        return $dependents;
    }

    /**
     * @param string      $key         モジュールキー
     * @param string|null $archivePath DB の archive_path
     */
    private function tryReadManifest(string $key, ?string $archivePath): ?ModuleManifest
    {
        $zipPath = $this->paths->resolveArchiveAbsolutePath($key, $archivePath);
        if ($zipPath === null) {
            return null;
        }

        try {
            return $this->manifests->readFromZip($zipPath);
        } catch (InvalidModuleArchive) {
            return null;
        }
    }
}
