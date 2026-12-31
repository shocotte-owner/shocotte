<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * 同意画面用の認可要求プレビュー
 */
readonly class OAuthConsentView
{
    /**
     * @param string                                       $authorizationId  許可／拒否用の一時識別子
     * @param string                                       $clientId         Public client 識別子
     * @param string                                       $clientName       Client 表示名
     * @param string                                       $resource         Canonical resource
     * @param string                                       $resourceKind     Theme または content
     * @param list<array{id: string, description: string}> $scopes           要求 scope
     * @param boolean                                      $publishRequested Publish scope が含まれるか
     * @param boolean                                      $userCanPublish   利用者が公開 ability を持つか
     */
    public function __construct(
        public string $authorizationId,
        public string $clientId,
        public string $clientName,
        public string $resource,
        public string $resourceKind,
        public array $scopes,
        public bool $publishRequested,
        public bool $userCanPublish,
    ) {}
}
