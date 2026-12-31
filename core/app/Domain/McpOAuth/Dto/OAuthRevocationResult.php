<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * RFC 7009 revocation の結果
 */
readonly class OAuthRevocationResult
{
    /**
     * @param integer     $status           HTTP ステータス
     * @param string|null $error            OAuth error code
     * @param string|null $errorDescription エラー説明
     */
    public function __construct(
        public int $status,
        public ?string $error = null,
        public ?string $errorDescription = null,
    ) {}

    /**
     * 失効成功または未知 token（RFC 7009 の 200）
     */
    public static function ok(): self
    {
        return new self(200);
    }

    /**
     * 必須パラメータ欠落
     *
     * @param string $description エラー説明
     */
    public static function invalidRequest(string $description): self
    {
        return new self(400, 'invalid_request', $description);
    }

    /**
     * Client 不正または token の所有者不一致
     *
     * @param string $description エラー説明
     */
    public static function unauthorizedClient(string $description): self
    {
        return new self(401, 'unauthorized_client', $description);
    }

    /**
     * JSON エラー本文があるか
     */
    public function hasErrorBody(): bool
    {
        return $this->error !== null;
    }

    /**
     * OAuth エラー JSON を返す
     *
     * @return array{error: string, error_description: string}
     */
    public function errorBody(): array
    {
        return [
            'error' => (string) $this->error,
            'error_description' => (string) $this->errorDescription,
        ];
    }
}
