<?php

declare(strict_types=1);

namespace App\Contracts;

/**
 * モジュール有効判定（権限カタログ合成などが参照）
 */
interface ModuleEnablement
{
    /**
     * 指定モジュールが有効か
     *
     * @param  string $module モジュールキー
     */
    public function enabled(string $module): bool;
}
