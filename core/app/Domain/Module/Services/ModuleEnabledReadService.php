<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Models\Module;
use Illuminate\Support\Facades\Schema;

/**
 * DB 上の有効モジュールキーを読む
 */
final class ModuleEnabledReadService
{
    /**
     * installed かつ enabled のモジュールキー一覧（未登録時は空）
     *
     * @return list<string>
     */
    public function listEnabledKeys(): array
    {
        if (! Schema::hasTable('modules')) {
            return [];
        }

        /** @var list<string> $keys */
        $keys = Module::query()
            ->where('installed', true)
            ->where('enabled', true)
            ->orderBy('key')
            ->pluck('key')
            ->all();

        return $keys;
    }
}
