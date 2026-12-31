<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

use League\OAuth2\Server\RequestTypes\AuthorizationRequest;

/**
 * RFC 8707 resource を保持する認可要求
 */
class McpAuthorizationRequest extends AuthorizationRequest
{
    private string $resource;

    /**
     * Canonical resource を設定
     *
     * @param string $resource Canonical resource
     */
    public function setResource(string $resource): void
    {
        $this->resource = $resource;
    }

    /**
     * Canonical resource を返す
     */
    public function getResource(): string
    {
        return $this->resource;
    }
}
