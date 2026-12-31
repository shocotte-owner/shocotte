<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\SqlLike;
use Tests\TestCase;

/** {@see SqlLike} */
final class SqlLikeTest extends TestCase
{
    /** LIKE 特殊文字をエスケープする */
    public function test_escape_escapes_like_metacharacters(): void
    {
        $this->assertSame('a\\%b\\_c\\\\d', SqlLike::escape('a%b_c\\d'));
    }

    /** 部分一致 / 前方一致パターンを組み立てる */
    public function test_contains_and_prefix_patterns(): void
    {
        $this->assertSame('%hero%', SqlLike::contains('hero'));
        $this->assertSame('image/%', SqlLike::prefix('image/'));
    }
}
