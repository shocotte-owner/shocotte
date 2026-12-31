<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Content\Exceptions\ContentUpdateConflict;
use App\Support\ContentOptimisticLock;
use Carbon\CarbonImmutable;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * ContentOptimisticLock の照合契約
 */
class ContentOptimisticLockTest extends TestCase
{
    /** 秒が一致すれば通る */
    public function test_assert_matches_accepts_same_second(): void
    {
        $current = CarbonImmutable::parse('2026-09-21T01:00:00+09:00');

        ContentOptimisticLock::assertMatches(
            $current,
            '2026-09-21T01:00:00+09:00',
        );

        $this->addToAssertionCount(1);
    }

    /** 秒が違えば競合 */
    public function test_assert_matches_rejects_different_second(): void
    {
        $this->expectException(ContentUpdateConflict::class);

        ContentOptimisticLock::assertMatches(
            CarbonImmutable::parse('2026-09-21T01:00:00+09:00'),
            '2026-09-21T01:00:01+09:00',
        );
    }

    /** 解析不能は競合 */
    public function test_assert_matches_rejects_unparseable(): void
    {
        $this->expectException(ContentUpdateConflict::class);

        ContentOptimisticLock::assertMatches(
            CarbonImmutable::parse('2026-09-21T01:00:00Z'),
            'not-a-date',
        );
    }

    /**
     * pull は属性から除去する
     *
     * @param  array<string, mixed> $attributes 入力
     * @param  string               $expected   取り出し値
     */
    #[DataProvider('pullProvider')]
    public function test_pull_client_updated_at(array $attributes, string $expected): void
    {
        $attrs = $attributes;
        $pulled = ContentOptimisticLock::pullClientUpdatedAt($attrs);

        $this->assertSame($expected, $pulled);
        $this->assertArrayNotHasKey('updated_at', $attrs);
    }

    /**
     * @return array<string, array{0: array<string, mixed>, 1: string}>
     */
    public static function pullProvider(): array
    {
        return [
            'iso' => [
                ['title' => 'x', 'updated_at' => '2026-09-21T01:00:00Z'],
                '2026-09-21T01:00:00Z',
            ],
        ];
    }

    /** pull 欠落は競合 */
    public function test_pull_rejects_missing(): void
    {
        $this->expectException(ContentUpdateConflict::class);
        $attrs = ['title' => 'x'];
        ContentOptimisticLock::pullClientUpdatedAt($attrs);
    }
}
