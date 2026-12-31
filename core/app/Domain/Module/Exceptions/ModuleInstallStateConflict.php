<?php

declare(strict_types=1);

namespace App\Domain\Module\Exceptions;

use RuntimeException;

/**
 * install 前状態が操作と矛盾する（例: 既に installed）
 */
final class ModuleInstallStateConflict extends RuntimeException
{
    /**
     * @param array<string, list<string>> $errors Wire camel キー別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Module install state conflict.');
    }
}
