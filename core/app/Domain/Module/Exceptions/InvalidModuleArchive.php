<?php

declare(strict_types=1);

namespace App\Domain\Module\Exceptions;

use RuntimeException;

/**
 * モジュール zip / manifest の検証エラー
 */
final class InvalidModuleArchive extends RuntimeException
{
    /**
     * @param array<string, list<string>> $errors Wire camel キー別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Invalid module archive.');
    }
}
