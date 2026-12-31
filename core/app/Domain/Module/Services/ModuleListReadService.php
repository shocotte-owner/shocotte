<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\AdminModuleEntry;
use App\Models\Module;

/**
 * modules 表の一覧読取
 */
final class ModuleListReadService
{
    /**
     * 登録済みモジュール行を key 昇順で返す
     *
     * @return list<AdminModuleEntry>
     */
    public function listAll(): array
    {
        $rows = Module::query()->orderBy('key')->get();

        $entries = [];
        foreach ($rows as $row) {
            $entries[] = new AdminModuleEntry(
                key: $row->key,
                bundled: $row->bundled,
                installed: $row->installed,
                enabled: $row->enabled,
                archivePath: $row->archive_path,
                version: $row->version,
            );
        }

        return $entries;
    }
}
