<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Enums;

/**
 * MCP HTTP 監査の種別（入口／Tool）
 */
enum McpHttpAuditKind: string
{
    case Entry = 'entry';
    case Tool = 'tool';
}
