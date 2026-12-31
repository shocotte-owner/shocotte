<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Dto;

use DateTimeImmutable;
use InvalidArgumentException;
use Laravel\Passport\Bridge\AccessToken;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Key\InMemory;
use Lcobucci\JWT\Signer\Rsa\Sha256;
use League\OAuth2\Server\CryptKeyInterface;
use League\OAuth2\Server\Entities\ClientEntityInterface;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use RuntimeException;
use SensitiveParameter;

/**
 * Issuer と resource audience を持つ MCP access token
 */
class McpAccessToken extends AccessToken
{
    private CryptKeyInterface $signingKey;

    /**
     * @param string|null            $userIdentifier 利用者識別子
     * @param ScopeEntityInterface[] $scopes         Scope entity
     * @param ClientEntityInterface  $client         OAuth client
     * @param string                 $issuer         認可サーバー issuer
     * @param string                 $resource       Canonical resource
     */
    public function __construct(
        ?string $userIdentifier,
        array $scopes,
        ClientEntityInterface $client,
        private readonly string $issuer,
        private readonly string $resource,
    ) {
        if ($userIdentifier === '') {
            throw new InvalidArgumentException('User identifier must not be empty');
        }

        parent::__construct($userIdentifier, $scopes, $client);
    }

    /**
     * JWT 署名鍵を設定
     *
     * @param CryptKeyInterface $privateKey JWT 署名鍵
     */
    public function setPrivateKey(
        #[SensitiveParameter]
        CryptKeyInterface $privateKey,
    ): void {
        $this->signingKey = $privateKey;
    }

    /**
     * Canonical resource を返す
     */
    public function getResource(): string
    {
        return $this->resource;
    }

    /**
     * RFC 8707 audience を含む JWT を生成
     */
    public function toString(): string
    {
        $privateKey = $this->signingKey->getKeyContents();
        if ($privateKey === '') {
            throw new RuntimeException('Private key is empty');
        }
        $issuer = $this->issuer;
        $resource = $this->resource;
        if ($issuer === '' || $resource === '') {
            throw new RuntimeException('Issuer and resource must not be empty');
        }

        $configuration = Configuration::forAsymmetricSigner(
            new Sha256,
            InMemory::plainText($privateKey, $this->signingKey->getPassPhrase() ?? ''),
            InMemory::plainText('empty', 'empty'),
        );
        $now = new DateTimeImmutable;

        return $configuration->builder()
            ->issuedBy($issuer)
            ->permittedFor($resource)
            ->identifiedBy($this->getIdentifier())
            ->issuedAt($now)
            ->canOnlyBeUsedAfter($now)
            ->expiresAt($this->getExpiryDateTime())
            ->relatedTo($this->getUserIdentifier() ?? $this->getClient()->getIdentifier())
            ->withClaim('client_id', $this->getClient()->getIdentifier())
            ->withClaim('scopes', $this->getScopes())
            ->getToken($configuration->signer(), $configuration->signingKey())
            ->toString();
    }
}
