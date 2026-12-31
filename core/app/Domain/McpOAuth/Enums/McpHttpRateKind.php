<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Enums;

/**
 * MCP HTTP 回数制限の対象種別
 */
enum McpHttpRateKind: string
{
    case Entry = 'entry';
    case Tool = 'tool';
}
