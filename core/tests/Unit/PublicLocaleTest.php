<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\PublicLocale;
use Illuminate\Http\Request;
use Tests\TestCase;

/** {@see PublicLocale} の辞書スキャンと正規化 */
final class PublicLocaleTest extends TestCase
{
    /** ja / en の public.php が存在する */
    public function test_available_codes_includes_ja_and_en(): void
    {
        $codes = PublicLocale::availableCodes();

        self::assertContains('ja', $codes);
        self::assertContains('en', $codes);
    }

    /** normalize は未対応値をフォールバックへ */
    public function test_normalize_falls_back_for_unknown_locale(): void
    {
        self::assertSame('ja', PublicLocale::normalize('xx'));
    }

    /** normalizeWithin は許可リスト外をフォールバックへ */
    public function test_normalize_within_respects_allowed_list(): void
    {
        self::assertSame('ja', PublicLocale::normalizeWithin('fr', ['ja', 'en']));
        self::assertSame('ja', PublicLocale::normalizeWithin('xx', ['ja', 'en']));
        self::assertSame('en', PublicLocale::normalizeWithin('en', ['ja', 'en']));
    }

    /** shouldApply は会員・公開フォーム・EC 公開 API で true */
    public function test_should_apply_for_member_forms_and_ec_api(): void
    {
        self::assertTrue(
            PublicLocale::shouldApply(Request::create('/api/member/login', 'POST')),
        );
        self::assertTrue(
            PublicLocale::shouldApply(Request::create('/api/forms/contact', 'POST')),
        );
        self::assertTrue(
            PublicLocale::shouldApply(Request::create('/api/public/ec/cart', 'GET')),
        );
        self::assertTrue(
            PublicLocale::shouldApply(Request::create('/api/public/ec/orders', 'POST')),
        );
        self::assertFalse(
            PublicLocale::shouldApply(Request::create('/api/admin/pages', 'GET')),
        );
        self::assertFalse(
            PublicLocale::shouldApply(Request::create('/api/public/settings', 'GET')),
        );
    }
}
