<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Builders\MemberLoginFrontUrl;
use Tests\TestCase;

/**
 * 確認後ログイン URL
 */
final class MemberLoginFrontUrlTest extends TestCase
{
    /** 戻り先があるときだけ redirect を付ける */
    public function test_appends_safe_redirect_on_verified_login(): void
    {
        $url = MemberLoginFrontUrl::afterEmailVerification(true, '/shop/checkout');
        $this->assertStringContainsString('/member/login?', $url);
        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $this->assertSame('1', $query['verified']);
        $this->assertSame('/shop/checkout', $query['redirect']);
    }

    /** 外部 URL は付けない */
    public function test_omits_unsafe_redirect(): void
    {
        $url = MemberLoginFrontUrl::afterEmailVerification(false, 'https://attacker.example/');
        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $this->assertSame('0', $query['verified']);
        $this->assertArrayNotHasKey('redirect', $query);
    }
}
