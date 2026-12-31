<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportSlug;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** テーマ import slug 検証 */
final class ThemeImportSlugTest extends TestCase
{
    /**
     * 合法 slug を受理する
     *
     * @param  string $slug テーマ slug
     */
    #[DataProvider('validSlugProvider')]
    public function test_accepts_valid_slugs(string $slug): void
    {
        ThemeImportSlug::assertValid($slug);
        $this->addToAssertionCount(1);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function validSlugProvider(): array
    {
        return [
            'simple' => ['my-corp'],
            'digits' => ['theme2'],
        ];
    }

    /** 空 slug を拒否する */
    public function test_rejects_empty_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('must not be empty');

        ThemeImportSlug::assertValid('');
    }

    /** 予約 slug _shared を拒否する */
    public function test_rejects_reserved_shared_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('reserved');

        ThemeImportSlug::assertValid('_shared');
    }

    /** 大文字を含む slug を拒否する */
    public function test_rejects_uppercase_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('invalid');

        ThemeImportSlug::assertValid('MyTheme');
    }

    /** ハイフン始まり slug を拒否する */
    public function test_rejects_leading_hyphen_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('invalid');

        ThemeImportSlug::assertValid('-bad');
    }
}
