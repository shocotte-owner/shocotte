<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Enums;

/**
 * コンテンツ MCP の OAuth scope
 */
enum McpContentScope: string
{
    case Read = 'mcp:content:read';
    case Write = 'mcp:content:write';
    case Publish = 'mcp:content:publish';
}
