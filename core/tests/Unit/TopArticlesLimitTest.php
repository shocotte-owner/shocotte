<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\ValueObjects\TopArticlesLimit;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** TOP articles 表示件数 */
final class TopArticlesLimitTest extends TestCase
{
    /**
     * 範囲内はそのまま、不正は既定
     *
     * @param integer|null $input    入力件数
     * @param integer      $expected 期待件数
     */
    #[DataProvider('normalizeProvider')]
    public function test_normalize(?int $input, int $expected): void
    {
        self::assertSame($expected, TopArticlesLimit::normalize($input));
    }

    /**
     * @return list<array{0: int|null, 1: int}>
     */
    public static function normalizeProvider(): array
    {
        return [
            [5, 5],
            [7, 7],
            [20, 20],
            [100, 100],
            [null, TopArticlesLimit::DEFAULT],
            [0, TopArticlesLimit::DEFAULT],
            [101, TopArticlesLimit::DEFAULT],
        ];
    }

    /** Wire から範囲内だけ通す */
    public function test_try_from_wire(): void
    {
        self::assertSame(10, TopArticlesLimit::tryFromWire(10));
        self::assertSame(7, TopArticlesLimit::tryFromWire(7));
        self::assertSame(10, TopArticlesLimit::tryFromWire('10'));
        self::assertNull(TopArticlesLimit::tryFromWire(0));
        self::assertNull(TopArticlesLimit::tryFromWire(101));
        self::assertNull(TopArticlesLimit::tryFromWire('abc'));
        self::assertNull(TopArticlesLimit::tryFromWire(10.5));
    }
}
