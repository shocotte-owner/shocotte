<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\AdminLocale;
use Tests\TestCase;

/** {@see AdminLocale} の locale スキャン・正規化・既定解決 */
final class AdminLocaleTest extends TestCase
{
    /** ja / en の admin.php が存在する */
    public function test_available_codes_includes_ja_and_en(): void
    {
        $codes = AdminLocale::availableCodes();

        self::assertContains('ja', $codes);
        self::assertContains('en', $codes);
    }

    /** 未対応 locale は ja にフォールバック */
    public function test_normalize_falls_back_for_unknown_code(): void
    {
        self::assertSame('ja', AdminLocale::normalize('xx'));
    }

    /** defaultLocale は APP_LOCALE を正規化する */
    public function test_default_locale_uses_app_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);

        self::assertSame('en', AdminLocale::defaultLocale());
    }

    /** apply は validation 名前空間へ admin.validation を merge する */
    public function test_apply_merges_validation_lines(): void
    {
        AdminLocale::apply('ja');

        self::assertSame('ja', app()->getLocale());
        self::assertSame(':attributeは必須です。', __('validation.required'));
    }
}
