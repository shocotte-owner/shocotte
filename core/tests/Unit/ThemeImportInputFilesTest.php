<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportInputFiles;
use Tests\TestCase;

/** テーマ取込で受理する部品ファイル名 */
final class ThemeImportInputFilesTest extends TestCase
{
    /** 会員部品 HTML は受理する */
    public function test_allows_member_part_file_names(): void
    {
        self::assertTrue(ThemeImportInputFiles::isAllowed('page.member-login.html'));
        self::assertTrue(ThemeImportInputFiles::isAllowed('page.member-account.html'));
    }

    /** EC 部品 HTML は受理する */
    public function test_allows_ec_part_file_names(): void
    {
        self::assertTrue(ThemeImportInputFiles::isAllowed('page.ec-cart.html'));
        self::assertTrue(ThemeImportInputFiles::isAllowed('page.ec-product-list.html'));
    }

    /** 未知の会員・EC ファイル名は拒否する */
    public function test_rejects_unknown_optional_part_file_names(): void
    {
        self::assertFalse(ThemeImportInputFiles::isAllowed('page.member-unknown.html'));
        self::assertFalse(ThemeImportInputFiles::isAllowed('page.ec-unknown.html'));
    }
}
