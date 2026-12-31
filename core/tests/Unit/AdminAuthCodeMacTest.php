<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminAuthCodeMac;
use Tests\TestCase;

/**
 * メールコードの HMAC と高エントロピーコードのハッシュ
 */
final class AdminAuthCodeMacTest extends TestCase
{
    /** 同じ要求 ID とコードだけが一致する */
    public function test_mac_matches_only_the_same_challenge_and_code(): void
    {
        $mac = app(AdminAuthCodeMac::class);
        $stored = $mac->sign('15', '012345');

        self::assertTrue($mac->matches('15', '012345', $stored));
        self::assertFalse($mac->matches('15', '012346', $stored));
        self::assertFalse($mac->matches('16', '012345', $stored));
        self::assertNotSame('012345', $stored);
    }

    /** 先頭ゼロを落とした数値とは一致しない */
    public function test_mac_keeps_leading_zeros_in_the_code(): void
    {
        $mac = app(AdminAuthCodeMac::class);
        $stored = $mac->sign('4', '012345');

        self::assertFalse($mac->matches('4', '12345', $stored));
    }

    /** 鍵が変わると識別子が変わる */
    public function test_key_id_changes_when_the_app_key_changes(): void
    {
        $mac = app(AdminAuthCodeMac::class);
        $before = $mac->keyId();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);

        self::assertNotSame($before, $mac->keyId());
        self::assertSame(16, strlen($mac->keyId()));
    }

    /** 復旧コードは平文を保存せず、別のコードは別ハッシュになる */
    public function test_high_entropy_hash_does_not_keep_the_code(): void
    {
        $mac = app(AdminAuthCodeMac::class);
        $code = str_repeat('ab', 16);
        $hash = $mac->hashHighEntropyCode($code);

        self::assertNotSame($code, $hash);
        self::assertSame($hash, $mac->hashHighEntropyCode($code));
        self::assertNotSame($hash, $mac->hashHighEntropyCode($code.'x'));
    }
}
