<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeBuiltinSlugs;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** 同梱テーマ識別子リストの整合 */
final class ThemeBuiltinSlugsTest extends TestCase
{
    /** TS builtin-slugs.ts と同じ 2 件を固定する（default / journal） */
    #[Test]
    public function test_builtin_slugs_match_product_bundle(): void
    {
        $this->assertSame(
            ['default', 'journal'],
            ThemeBuiltinSlugs::SLUGS,
        );
    }
}
