<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use DateTimeImmutable;
use Illuminate\Contracts\Config\Repository;
use Laravel\Passport\Passport;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Key\InMemory;
use Lcobucci\JWT\Signer\Rsa\Sha256;
use Lcobucci\JWT\UnencryptedToken;
use Lcobucci\JWT\Validation\Constraint\SignedWith;
use Throwable;

/**
 * MCP access token JWT の署名検証と claim 読取
 */
readonly class McpOAuthAccessTokenJwtReader
{
    /**
     * @param Repository $config アプリケーション設定
     */
    public function __construct(private Repository $config) {}

    /**
     * 署名済み JWT から jti を返す（不正なら null）
     *
     * @param string $jwt Access token JWT
     */
    public function accessTokenId(string $jwt): ?string
    {
        $claims = $this->parse($jwt);

        return $claims['jti'] ?? null;
    }

    /**
     * 署名済み JWT claim を返す（不正・鍵無しは null）
     *
     * @param string $jwt Access token JWT
     * @return array{
     *     jti: string,
     *     issuer: string,
     *     audiences: list<string>,
     *     subject: string,
     *     expiresAt: DateTimeImmutable|null
     * }|null
     */
    public function parse(string $jwt): ?array
    {
        $token = $this->parseSignedToken($jwt);
        if ($token === null) {
            return null;
        }

        return $this->claimsFromToken($token);
    }

    /**
     * 公開鍵が読めるか（検証不能の 503 判定用）
     */
    public function hasPublicKey(): bool
    {
        $key = $this->publicKeyContents();

        return is_string($key) && $key !== '';
    }

    /**
     * 署名検証済み JWT を返す
     *
     * @param string $jwt Access token JWT
     */
    private function parseSignedToken(string $jwt): ?UnencryptedToken
    {
        if ($jwt === '') {
            return null;
        }

        $publicKey = $this->publicKeyContents();
        if ($publicKey === null || $publicKey === '') {
            return null;
        }

        try {
            $configuration = Configuration::forSymmetricSigner(
                new Sha256,
                InMemory::plainText('empty', 'empty'),
            );
            $parsed = $configuration->parser()->parse($jwt);
            $configuration->validator()->assert(
                $parsed,
                new SignedWith(new Sha256, InMemory::plainText($publicKey)),
            );
        } catch (Throwable) {
            return null;
        }

        return $parsed instanceof UnencryptedToken ? $parsed : null;
    }

    /**
     * JWT claim を検証用配列にする
     *
     * @param UnencryptedToken $token 署名済み JWT
     * @return array{
     *     jti: string,
     *     issuer: string,
     *     audiences: list<string>,
     *     subject: string,
     *     expiresAt: DateTimeImmutable|null
     * }|null
     */
    private function claimsFromToken(UnencryptedToken $token): ?array
    {
        $jti = $token->claims()->get('jti');
        $issuer = $token->claims()->get('iss');
        $subject = $token->claims()->get('sub');
        if (! is_string($jti) || $jti === '') {
            return null;
        }
        if (! is_string($issuer) || $issuer === '') {
            return null;
        }
        if (! is_string($subject) || $subject === '') {
            return null;
        }

        $expiresAt = $token->claims()->get('exp');

        return [
            'jti' => $jti,
            'issuer' => $issuer,
            'audiences' => $this->normalizeAudiences($token->claims()->get('aud')),
            'subject' => $subject,
            'expiresAt' => $expiresAt instanceof DateTimeImmutable ? $expiresAt : null,
        ];
    }

    /**
     * aud claim を文字列配列にする
     *
     * @param mixed $audience JWT aud
     * @return list<string>
     */
    private function normalizeAudiences(mixed $audience): array
    {
        if (is_string($audience) && $audience !== '') {
            return [$audience];
        }

        if (! is_array($audience)) {
            return [];
        }

        $normalized = [];
        foreach ($audience as $entry) {
            if (is_string($entry) && $entry !== '') {
                $normalized[] = $entry;
            }
        }

        return $normalized;
    }

    /**
     * Passport public key の内容を返す
     *
     * null はファイル／設定が無い（検証不能）
     */
    private function publicKeyContents(): ?string
    {
        $key = str_replace('\\n', "\n", (string) $this->config->get('passport.public_key', ''));
        if ($key !== '') {
            return $key;
        }

        $path = Passport::keyPath('oauth-public.key');
        if (! is_readable($path)) {
            return null;
        }

        $contents = file_get_contents($path);

        return is_string($contents) ? $contents : null;
    }
}
