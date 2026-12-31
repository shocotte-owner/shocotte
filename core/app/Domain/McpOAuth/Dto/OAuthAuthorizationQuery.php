<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

/**
 * 認可エンドポイントのクエリ（同意用）
 */
readonly class OAuthAuthorizationQuery
{
    /**
     * @param string $responseType        Response type
     * @param string $clientId            Client 識別子
     * @param string $redirectUri         Redirect URI
     * @param string $scope               空白区切り scope
     * @param string $state               State
     * @param string $codeChallenge       Code challenge
     * @param string $codeChallengeMethod Code challenge method
     * @param string $resource            RFC 8707 resource
     */
    public function __construct(
        public string $responseType,
        public string $clientId,
        public string $redirectUri,
        public string $scope,
        public string $state,
        public string $codeChallenge,
        public string $codeChallengeMethod,
        public string $resource,
    ) {}

    /**
     * 連想配列から作成する（欠落は空文字）
     *
     * @param array<string, mixed> $input 入力
     */
    public static function fromInput(array $input): self
    {
        return new self(
            self::stringValue($input, 'response_type'),
            self::stringValue($input, 'client_id'),
            self::stringValue($input, 'redirect_uri'),
            self::stringValue($input, 'scope'),
            self::stringValue($input, 'state'),
            self::stringValue($input, 'code_challenge'),
            self::stringValue($input, 'code_challenge_method'),
            self::stringValue($input, 'resource'),
        );
    }

    /**
     * League ServerRequest 用のクエリ配列
     *
     * @return array<string, string>
     */
    public function toQueryParams(): array
    {
        return array_filter(
            [
                'response_type' => $this->responseType,
                'client_id' => $this->clientId,
                'redirect_uri' => $this->redirectUri,
                'scope' => $this->scope,
                'state' => $this->state,
                'code_challenge' => $this->codeChallenge,
                'code_challenge_method' => $this->codeChallengeMethod,
                'resource' => $this->resource,
            ],
            static fn (string $value): bool => $value !== '',
        );
    }

    /**
     * authorizationId 用の永続化配列
     *
     * @return array<string, string>
     */
    public function toStoredParams(): array
    {
        return [
            'response_type' => $this->responseType,
            'client_id' => $this->clientId,
            'redirect_uri' => $this->redirectUri,
            'scope' => $this->scope,
            'state' => $this->state,
            'code_challenge' => $this->codeChallenge,
            'code_challenge_method' => $this->codeChallengeMethod,
            'resource' => $this->resource,
        ];
    }

    /**
     * スカラー入力を trim 済み文字列にする
     *
     * @param array<string, mixed> $input 入力
     * @param string               $key   キー
     */
    private static function stringValue(array $input, string $key): string
    {
        $value = $input[$key] ?? null;
        if (! is_scalar($value)) {
            return '';
        }

        return trim((string) $value);
    }
}
