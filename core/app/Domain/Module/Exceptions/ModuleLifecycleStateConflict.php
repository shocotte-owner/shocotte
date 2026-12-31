<?php

declare(strict_types=1);

namespace App\Domain\Module\Exceptions;

use RuntimeException;

/**
 * enable / disable / uninstall の前提状態と矛盾する
 */
final class ModuleLifecycleStateConflict extends RuntimeException
{
    /**
     * @param array<string, list<string>> $errors Wire camel キー別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Module lifecycle state conflict.');
    }
}
