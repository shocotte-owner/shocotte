<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use RuntimeException;

/**
 * モジュール zip の検証用公開鍵
 */
final class ModuleSignature
{
    public const string PUBLIC_KEY = 'EhOVobmCna2fHvUB+JrIxSdUVUYg8xI24kihq9d7wmY=';

    /**
     * 検証に使う公開鍵
     * APP_ENV が testing で設定があるときだけその値を使い、それ以外はこの定数を使う
     */
    public static function publicKey(): string
    {
        if (app()->environment('testing')) {
            $override = config('shocotte.modules.signing_public_key');
            if (is_string($override) && $override !== '') {
                return $override;
            }
        }

        return self::PUBLIC_KEY;
    }

    /**
     * Base64 の公開鍵を 32 バイトに戻す
     *
     * @param string $encoded Base64 の公開鍵
     * @return non-empty-string
     *
     * @throws RuntimeException 公開鍵が 32 バイトでないとき
     */
    public static function decoded(string $encoded): string
    {
        $decoded = base64_decode($encoded, true);
        if (! is_string($decoded) || strlen($decoded) !== SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES) {
            throw new RuntimeException('Module verification key is invalid.');
        }

        return $decoded;
    }
}
