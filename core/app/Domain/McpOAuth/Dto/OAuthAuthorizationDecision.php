<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * 許可／拒否後にブラウザへ返す redirect
 */
readonly class OAuthAuthorizationDecision
{
    /**
     * @param string $redirectUri Client callback（code または error 付き）
     */
    public function __construct(public string $redirectUri) {}
}
