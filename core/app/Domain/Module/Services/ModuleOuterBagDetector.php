<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use ZipArchive;

/**
 * 納品用外袋 zip の検出（ルートに module.json が無く、直下に *.zip がある）
 */
final class ModuleOuterBagDetector
{
    /**
     * 外袋なら InvalidModuleArchive を投げる
     *
     * @param string $zipAbsolutePath アップロード zip の絶対パス
     *
     * @throws InvalidModuleArchive 外袋と判定したとき
     */
    public function assertNotOuterBag(string $zipAbsolutePath): void
    {
        if (! $this->isOuterBag($zipAbsolutePath)) {
            return;
        }

        throw new InvalidModuleArchive([
            'file' => [
                __('admin.ui.modules.errors.outerBag'),
            ],
        ]);
    }

    /**
     * 外袋ヒューリスティックに一致するか
     *
     * @param string $zipAbsolutePath Zip 絶対パス
     */
    public function isOuterBag(string $zipAbsolutePath): bool
    {
        $zip = new ZipArchive;
        if ($zip->open($zipAbsolutePath) !== true) {
            return false;
        }

        try {
            $hasModuleJson = $zip->getFromName('module.json') !== false;
            if ($hasModuleJson) {
                return false;
            }

            return $this->hasRootLevelZipEntry($zip);
        } finally {
            $zip->close();
        }
    }

    /**
     * ルート直下に 1 つ以上の *.zip があるか
     *
     * @param ZipArchive $zip 開いたアーカイブ
     */
    private function hasRootLevelZipEntry(ZipArchive $zip): bool
    {
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);
            if ($name === false) {
                continue;
            }

            $normalized = str_replace('\\', '/', $name);
            if (str_ends_with($normalized, '/')) {
                continue;
            }

            if (str_contains($normalized, '/')) {
                continue;
            }

            if (str_ends_with(strtolower($normalized), '.zip')) {
                return true;
            }
        }

        return false;
    }
}
