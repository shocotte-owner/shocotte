<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\FormatMailDate;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** メール文面用日付表示 */
class FormatMailDateTest extends TestCase
{
    /** YYYY-MM-DD を mailLocale の日付表記にする */
    public function test_formats_ymd_for_mail_locale(): void
    {
        $this->assertSame('2026/03/15', FormatMailDate::fromYmd('2026-03-15', 'ja'));
        $this->assertSame('03/15/2026', FormatMailDate::fromYmd('2026-03-15', 'en'));
        $this->assertSame('15.03.2026', FormatMailDate::fromYmd('2026-03-15', 'de'));
        $this->assertSame('15/03/2026', FormatMailDate::fromYmd('2026-03-15', 'en-GB'));
        $this->assertSame('15/03/2026', FormatMailDate::fromYmd('2026-03-15', 'en_GB'));
    }

    /** locale が違えば表示が分かれる（生 YYYY-MM-DD 固定の否定） */
    public function test_does_not_keep_raw_ymd_for_valid_dates(): void
    {
        $ja = FormatMailDate::fromYmd('2026-03-15', 'ja');
        $en = FormatMailDate::fromYmd('2026-03-15', 'en');

        $this->assertNotSame('2026-03-15', $ja);
        $this->assertNotSame('2026-03-15', $en);
        $this->assertNotSame($ja, $en);
    }

    /**
     * 不正な文字列はそのまま返す
     *
     * @param string $raw 入力
     */
    #[DataProvider('invalidYmdProvider')]
    public function test_returns_original_when_not_ymd(string $raw): void
    {
        $this->assertSame($raw, FormatMailDate::fromYmd($raw, 'ja'));
    }

    /**
     * @return array<string, array{0: string}>
     */
    public static function invalidYmdProvider(): array
    {
        return [
            'label' => ['公開日'],
            'empty' => [''],
            'datetime' => ['2026-03-15T00:00:00Z'],
            'slashed' => ['2026/03/15'],
        ];
    }
}
