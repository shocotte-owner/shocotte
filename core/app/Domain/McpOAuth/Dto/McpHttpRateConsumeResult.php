<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * MCP HTTP 回数制限の消費結果
 */
readonly class McpHttpRateConsumeResult
{
    /**
     * @param boolean                   $allowed   通したか
     * @param integer                   $status    HTTP ステータス
     * @param array{error: string}|null $errorBody エラー本文
     */
    private function __construct(
        public bool $allowed,
        public int $status,
        public ?array $errorBody = null,
    ) {}

    /**
     * 枠内で消費できた
     */
    public static function allowed(): self
    {
        return new self(allowed: true, status: 204);
    }

    /**
     * 回数超過
     */
    public static function tooManyRequests(): self
    {
        return new self(
            allowed: false,
            status: 429,
            errorBody: ['error' => 'rate_limited'],
        );
    }

    /**
     * token／resource 不正など
     *
     * @param integer              $status HTTP ステータス
     * @param array{error: string} $body   エラー本文
     */
    public static function rejected(int $status, array $body): self
    {
        return new self(allowed: false, status: $status, errorBody: $body);
    }

    /**
     * JSON エラー本文があるか
     */
    public function hasErrorBody(): bool
    {
        return $this->errorBody !== null;
    }
}
