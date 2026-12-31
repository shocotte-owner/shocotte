<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Enums\McpContentScope;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\ContentMcpSettingKey;
use Illuminate\Contracts\Config\Repository;

/**
 * コンテンツ MCP のサイト側公開許可（設定が OAuth scope より優先）
 */
readonly class ContentMcpPublishPolicy
{
    /**
     * @param SettingReadService $settingRead 設定読取
     * @param Repository         $config      アプリケーション設定
     */
    public function __construct(
        private SettingReadService $settingRead,
        private Repository $config,
    ) {}

    /**
     * サイト設定がコンテンツ MCP からの公開を許すか
     */
    public function allowsPublish(): bool
    {
        $key = ContentMcpSettingKey::AllowPublish;
        $value = $this->settingRead->value(
            $key->value,
            $key->configuredDefault(),
        );

        return $value === '1';
    }

    /**
     * resource に応じて実効 scope を返す（公開不許可なら publish を外す）
     *
     * @param  string       $resource Canonical resource
     * @param  list<string> $scopes   Token 由来 scope
     * @return list<string>
     */
    public function effectiveScopes(string $resource, array $scopes): array
    {
        if (! $this->isContentResource($resource) || $this->allowsPublish()) {
            return array_values($scopes);
        }

        return array_values(array_filter(
            $scopes,
            static fn (string $scope): bool => $scope !== McpContentScope::Publish->value,
        ));
    }

    /**
     * コンテンツ MCP の canonical resource か
     *
     * @param string $resource Canonical resource
     */
    private function isContentResource(string $resource): bool
    {
        $content = (string) $this->config->get('mcp_oauth.resources.content.resource', '');

        return $content !== '' && $resource === $content;
    }
}
