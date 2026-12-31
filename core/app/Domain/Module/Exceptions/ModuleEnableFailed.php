<?php

declare(strict_types=1);

namespace App\Domain\Module\Exceptions;

use RuntimeException;

/**
 * モジュール有効化（migrate / seed）の失敗
 */
final class ModuleEnableFailed extends RuntimeException
{
    /**
     * @param array<string, list<string>> $errors Wire camel キー別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Module enable failed.');
    }
}
