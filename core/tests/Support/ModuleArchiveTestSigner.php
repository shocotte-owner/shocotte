<?php

declare(strict_types=1);

namespace Tests\Support;

use RuntimeException;

/**
 * 自動テストがモジュール zip に署名するときだけ使う鍵
 * 製品の検証鍵ではない
 */
final class ModuleArchiveTestSigner
{
    private const string PUBLIC_KEY = 'myoMld9rJ03/NJ8MAKJFZb2HWbTHG+vls/OsYTnBFSE=';

    private const string SECRET_KEY = 'rAbaGgsKMY124YTh90uZIw57z+aCDJIRJSaf7qzl/W2bKgyV32snTf80nwwAokVlvYdZtMcb6+Wz86xhOcEVIQ==';

    /**
     * テスト用公開鍵
     */
    public static function publicKey(): string
    {
        return self::PUBLIC_KEY;
    }

    /**
     * module.json のバイト列にテスト鍵で署名する
     *
     * @param string $manifestBytes Module.json のバイト列
     *
     * @throws RuntimeException テスト鍵が不正、または本文が空のとき
     */
    public static function sign(string $manifestBytes): string
    {
        if ($manifestBytes === '') {
            throw new RuntimeException('Manifest bytes are empty.');
        }

        $secret = base64_decode(self::SECRET_KEY, true);
        if (! is_string($secret) || strlen($secret) !== SODIUM_CRYPTO_SIGN_SECRETKEYBYTES) {
            throw new RuntimeException('Test signing key is invalid.');
        }

        return base64_encode(sodium_crypto_sign_detached($manifestBytes, $secret));
    }
}
