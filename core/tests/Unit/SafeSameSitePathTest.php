<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\SafeSameSitePath;
use Tests\TestCase;

/**
 * 同一サイト path のオープンリダイレクト防止
 */
final class SafeSameSitePathTest extends TestCase
{
    /** 同一サイトのパス・クエリ・ハッシュは通す */
    public function test_allows_same_site_paths_including_query_and_hash(): void
    {
        $this->assertSame('/', SafeSameSitePath::tryFrom('/'));
        $this->assertSame('/member/account', SafeSameSitePath::tryFrom('  /member/account  '));
        $this->assertSame('/articles?page=2', SafeSameSitePath::tryFrom('/articles?page=2'));
        $this->assertSame('/articles#comments', SafeSameSitePath::tryFrom('/articles#comments'));
        $this->assertSame('/shop/checkout', SafeSameSitePath::tryFrom('/shop/checkout'));
    }

    /** null・空・空白・非文字列は捨てる */
    public function test_rejects_missing_or_blank_input(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom(null));
        $this->assertNull(SafeSameSitePath::tryFrom(''));
        $this->assertNull(SafeSameSitePath::tryFrom('   '));
        $this->assertNull(SafeSameSitePath::tryFrom(1));
    }

    /** 外部スキームとプロトコル相対は拒否する */
    public function test_rejects_schemes_and_protocol_relative_urls(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom('https://attacker.example/phishing'));
        $this->assertNull(SafeSameSitePath::tryFrom('http://attacker.example/'));
        $this->assertNull(SafeSameSitePath::tryFrom('//attacker.example/phishing'));
        $this->assertNull(SafeSameSitePath::tryFrom('///attacker.example/phishing'));
        $this->assertNull(SafeSameSitePath::tryFrom('javascript:alert(1)'));
        $this->assertNull(SafeSameSitePath::tryFrom('data:text/html,x'));
    }

    /** 先頭スラッシュが無い相対パスは拒否する */
    public function test_rejects_paths_that_do_not_start_with_a_slash(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom('member/account'));
        $this->assertNull(SafeSameSitePath::tryFrom('\\attacker.example'));
    }

    /** バックスラッシュと制御文字は拒否する */
    public function test_rejects_backslash_and_control_characters(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom('/\\attacker.example'));
        $this->assertNull(SafeSameSitePath::tryFrom("/\nattacker.example"));
        $this->assertNull(SafeSameSitePath::tryFrom("/\t//attacker.example"));
        $this->assertNull(SafeSameSitePath::tryFrom("/foo\0bar"));
    }

    /** 先頭がエンコードされた `/` でプロトコル相対になる値は拒否する */
    public function test_rejects_encoded_leading_separators(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom('%2F%2Fattacker.example'));
        $this->assertNull(SafeSameSitePath::tryFrom('%252F%252Fattacker.example'));
        $this->assertNull(SafeSameSitePath::tryFrom('/%2F%2Fattacker.example'));
        $this->assertNull(SafeSameSitePath::tryFrom('/%252F%252Fattacker.example'));
    }

    /** クエリの正当な %25 は残す */
    public function test_keeps_encoded_percent_in_the_query(): void
    {
        $this->assertSame('/search?q=100%25', SafeSameSitePath::tryFrom('/search?q=100%25'));
        $this->assertSame('/100%25-off', SafeSameSitePath::tryFrom('/100%25-off'));
    }

    /** 壊れた percent-encoding は拒否する */
    public function test_rejects_malformed_percent_encoding(): void
    {
        $this->assertNull(SafeSameSitePath::tryFrom('/%'));
        $this->assertNull(SafeSameSitePath::tryFrom('/foo%ZZbar'));
    }

    /** 同一オリジンの奇妙なパス（ホストではない）は許可する */
    public function test_keeps_a_same_origin_path_that_looks_like_a_url(): void
    {
        $this->assertSame(
            '/https://example.com',
            SafeSameSitePath::tryFrom('/https://example.com'),
        );
    }
}
