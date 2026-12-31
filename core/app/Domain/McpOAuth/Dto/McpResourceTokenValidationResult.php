<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * MCP protected resource 向け access token 検証結果
 */
readonly class McpResourceTokenValidationResult
{
    /**
     * @param boolean                   $active    利用可能か
     * @param integer                   $status    HTTP ステータス
     * @param string|null               $resource  Canonical resource
     * @param list<string>              $scopes    Scope 識別子
     * @param string|null               $userId    利用者識別子
     * @param string|null               $clientId  OAuth client id
     * @param string|null               $grantId   OAuth grant id（無いときは null）
     * @param array{error: string}|null $errorBody エラー本文
     */
    private function __construct(
        public bool $active,
        public int $status,
        public ?string $resource = null,
        public array $scopes = [],
        public ?string $userId = null,
        public ?string $clientId = null,
        public ?string $grantId = null,
        public ?array $errorBody = null,
    ) {}

    /**
     * 有効な access token
     *
     * @param string       $resource Canonical resource
     * @param list<string> $scopes   Scope 識別子
     * @param string       $userId   利用者識別子
     * @param string       $clientId OAuth client id
     * @param string|null  $grantId  OAuth grant id
     */
    public static function active(
        string $resource,
        array $scopes,
        string $userId,
        string $clientId,
        ?string $grantId,
    ): self {
        return new self(
            active: true,
            status: 200,
            resource: $resource,
            scopes: $scopes,
            userId: $userId,
            clientId: $clientId,
            grantId: $grantId,
        );
    }

    /**
     * 無効・不一致・失効・会員など
     */
    public static function unauthorized(): self
    {
        return new self(
            active: false,
            status: 401,
            errorBody: ['error' => 'invalid_token'],
        );
    }

    /**
     * resource 欠落など入力不正
     */
    public static function invalidRequest(): self
    {
        return new self(
            active: false,
            status: 400,
            errorBody: ['error' => 'invalid_request'],
        );
    }

    /**
     * 署名鍵が読めず検証不能
     */
    public static function unavailable(): self
    {
        return new self(
            active: false,
            status: 503,
            errorBody: ['error' => 'temporarily_unavailable'],
        );
    }

    /**
     * JSON エラー本文があるか
     */
    public function hasErrorBody(): bool
    {
        return $this->errorBody !== null;
    }
}
