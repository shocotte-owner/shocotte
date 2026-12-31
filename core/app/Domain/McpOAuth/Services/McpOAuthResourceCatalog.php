<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

/**
 * MCP OAuth resource と scope 集合の対応を解決する
 */
readonly class McpOAuthResourceCatalog
{
    /**
     * @param McpOAuthConfiguration $configuration OAuth 構成
     */
    public function __construct(private McpOAuthConfiguration $configuration) {}

    /**
     * resource が登録済み canonical resource か判定する
     *
     * @param string $resource Canonical resource
     */
    public function isKnownResource(string $resource): bool
    {
        foreach ($this->configuration->resources() as $definition) {
            if ($definition['resource'] === $resource) {
                return true;
            }
        }

        return false;
    }

    /**
     * resource が許可する scope だけを残す
     *
     * @param string       $resource Canonical resource
     * @param list<string> $scopeIds 要求された Scope 識別子
     * @return list<string>
     */
    public function filterScopesForResource(string $resource, array $scopeIds): array
    {
        foreach ($this->configuration->resources() as $definition) {
            if ($definition['resource'] !== $resource) {
                continue;
            }

            return array_values(array_intersect($scopeIds, $definition['scopes']));
        }

        return [];
    }

    /**
     * resource が scope 集合をすべて許可するか判定する
     *
     * @param string       $resource Canonical resource
     * @param list<string> $scopeIds Scope 識別子
     */
    public function allows(string $resource, array $scopeIds): bool
    {
        if ($scopeIds === []) {
            return false;
        }

        foreach ($this->configuration->resources() as $definition) {
            if ($definition['resource'] !== $resource) {
                continue;
            }

            return array_diff($scopeIds, $definition['scopes']) === [];
        }

        return false;
    }

    /**
     * scope 集合に対応する canonical resource を返す
     *
     * @param list<string> $scopeIds Scope 識別子
     */
    public function resourceForScopes(array $scopeIds): ?string
    {
        if ($scopeIds === []) {
            return null;
        }

        foreach ($this->configuration->resources() as $definition) {
            if (array_diff($scopeIds, $definition['scopes']) === []) {
                return $definition['resource'];
            }
        }

        return null;
    }
}
