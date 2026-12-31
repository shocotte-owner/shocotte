<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminTotp;
use Tests\TestCase;

/** ライブラリへ委譲した TOTP と管理認証の許容条件 */
final class AdminTotpTest extends TestCase
{
    /** RFC 6238 の SHA-1 ベクトルと大きな時刻を維持する */
    public function test_rfc6238_vectors(): void
    {
        config(['shocotte.admin_two_factor.totp.digits' => 8]);
        $totp = new AdminTotp;
        $secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
        foreach ([[59, '94287082'], [1111111109, '07081804'], [1111111111, '14050471'], [1234567890, '89005924'], [2000000000, '69279037'], [20000000000, '65353130']] as [$timestamp, $expected]) {
            self::assertSame($expected, $totp->currentCode($secret, $timestamp));
        }
    }

    /** 設定で選択できる SHA-256 と SHA-512 も RFC の値に一致する */
    public function test_rfc6238_sha256_and_sha512_vectors(): void
    {
        config(['shocotte.admin_two_factor.totp.digits' => 8]);
        foreach ([
            ['sha256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', '46119246'],
            ['sha512', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA', '90693936'],
        ] as [$algorithm, $secret, $expected]) {
            config(['shocotte.admin_two_factor.totp.algorithm' => $algorithm]);
            self::assertSame($expected, (new AdminTotp)->currentCode($secret, 59));
        }
    }

    /** 前後一ステップだけを許可し、使用済み以下は受理しない */
    public function test_window_boundaries_and_replay_protection(): void
    {
        $totp = new AdminTotp;
        $secret = 'JBSWY3DPEHPK3PXP';
        foreach ([299, 300, 329, 330] as $timestamp) {
            $step = intdiv($timestamp, 30);
            foreach ([-2, -1, 0, 1, 2] as $offset) {
                $candidate = $step + $offset;
                $code = $totp->currentCode($secret, $candidate * 30);
                $expected = abs($offset) <= 1 ? $candidate : null;
                self::assertSame($expected, $totp->matchingStep($secret, $code, $timestamp, null));
                self::assertNull($totp->matchingStep($secret, $code, $timestamp, $candidate));
            }
        }
        self::assertSame(0, $totp->matchingStep($secret, $totp->currentCode($secret, 0), 0, null));
    }

    /** 不正な鍵とコード、負の時刻は認証成功にしない */
    public function test_invalid_inputs_are_rejected(): void
    {
        $totp = new AdminTotp;
        foreach (['', '!!!', '0123456789', 'A'] as $secret) {
            self::assertSame('', $totp->currentCode($secret, 300));
            self::assertNull($totp->matchingStep($secret, '000000', 300, null));
        }
        foreach (['', '12345', '1234567', '１２３４５６', '00000a', ' 000000'] as $code) {
            self::assertNull($totp->matchingStep('JBSWY3DPEHPK3PXP', $code, 300, null));
        }
        self::assertSame('', $totp->currentCode('JBSWY3DPEHPK3PXP', -1));
        self::assertNull($totp->matchingStep('JBSWY3DPEHPK3PXP', '000000', -1, null));
    }

    /** 既存の小文字・空白・パディング付き鍵を利用できる */
    public function test_existing_secret_normalization_is_preserved(): void
    {
        $totp = new AdminTotp;
        self::assertSame($totp->currentCode('JBSWY3DPEHPK3PXP', 300), $totp->currentCode(' jbswy3dp ehpk3pxp==== ', 300));
    }

    /** 秘密鍵は従来と同じ 160 ビットで独立して生成される */
    public function test_generated_secrets_preserve_the_storage_format(): void
    {
        $totp = new AdminTotp;
        $secret = $totp->generateSecret();
        self::assertMatchesRegularExpression('/\A[A-Z2-7]{32}\z/', $secret);
        self::assertNotSame($secret, $totp->generateSecret());
    }

    /** 登録 URI で特殊文字と設定値が失われない */
    public function test_provisioning_uri_preserves_identity_and_parameters(): void
    {
        config([
            'shocotte.admin_two_factor.totp.period_seconds' => 60,
            'shocotte.admin_two_factor.totp.digits' => 8,
            'shocotte.admin_two_factor.totp.algorithm' => 'sha256',
        ]);
        $uri = (new AdminTotp)->provisioningUri('JBSWY3DPEHPK3PXP', 'サイト & CMS', 'admin+test@example.com');
        self::assertSame('otpauth', parse_url($uri, PHP_URL_SCHEME));
        self::assertSame('totp', parse_url($uri, PHP_URL_HOST));
        self::assertSame('/サイト & CMS:admin+test@example.com', rawurldecode((string) parse_url($uri, PHP_URL_PATH)));
        parse_str((string) parse_url($uri, PHP_URL_QUERY), $parameters);
        self::assertSame('JBSWY3DPEHPK3PXP', $parameters['secret']);
        self::assertSame('サイト & CMS', $parameters['issuer']);
        self::assertSame('sha256', strtolower($parameters['algorithm']));
        self::assertSame('8', $parameters['digits']);
        self::assertSame('60', $parameters['period']);
    }
}
