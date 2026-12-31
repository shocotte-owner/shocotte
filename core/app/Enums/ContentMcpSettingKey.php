<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * コンテンツ MCP の site_settings キー（config/shocotte.php と一致）
 */
enum ContentMcpSettingKey: string
{
    case AllowPublish = 'content_mcp_allow_publish';

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): string
    {
        $default = SiteSettings::definitions()[$this->value]['default'] ?? null;

        return $default === null ? '0' : (string) $default;
    }
}
