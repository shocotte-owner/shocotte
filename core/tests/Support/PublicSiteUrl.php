<?php

declare(strict_types=1);

namespace Tests\Support;

/**
 * テストが公開サイト origin を設定から読む
 */
final class PublicSiteUrl
{
    /**
     * SHOCOTTE_FRONT_URL（末尾スラッシュなし）
     */
    public static function origin(): string
    {
        return rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/');
    }

    /**
     * テーマ MCP resource
     */
    public static function mcpTheme(): string
    {
        return self::origin().'/mcp/theme';
    }

    /**
     * コンテンツ MCP resource
     */
    public static function mcpContent(): string
    {
        return self::origin().'/mcp/content';
    }
}
