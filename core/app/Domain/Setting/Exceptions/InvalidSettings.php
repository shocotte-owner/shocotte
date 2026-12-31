<?php

declare(strict_types=1);

namespace App\Domain\Setting\Exceptions;

use RuntimeException;

/**
 * サイト設定の意味検証エラー
 */
final class InvalidSettings extends RuntimeException
{
    /**
     * @param array<string, list<string>> $errors 設定キー別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Invalid site settings.');
    }
}
