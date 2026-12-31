<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Services\TranslatableContentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** translatable コンテンツの正規化と locale 解決 */
final class TranslatableContentServiceTest extends TestCase
{
    use RefreshDatabase;

    private TranslatableContentService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(TranslatableContentService::class);
    }

    /** 公開多言語 OFF 時は string を ja マップへ正規化する */
    public function test_normalize_for_storage_wraps_string_with_ja_when_disabled(): void
    {
        $this->assertSame(
            ['ja' => '見出し'],
            $this->service->normalizeForStorage('見出し'),
        );
    }

    /** 公開多言語 ON 時は訪問者 locale で解決し、未入力はフォールバックへ */
    public function test_resolve_string_uses_visitor_locale_and_fallback_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = ['ja' => '日本語', 'en' => 'English'];

        $this->assertSame('English', $this->service->resolveString($stored, 'en'));
        $this->assertSame('日本語', $this->service->resolveString(['ja' => '日本語'], 'en'));
    }

    /** 管理 Wire OFF 時は主言語の 1 文字列を返す */
    public function test_format_for_admin_wire_returns_string_when_disabled(): void
    {
        $this->assertSame(
            '見出し',
            $this->service->formatForAdminWire(['ja' => '見出し', 'en' => 'Title']),
        );
    }

    /** 管理 Wire ON 時は locale マップを返す */
    public function test_format_for_admin_wire_returns_map_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $map = ['ja' => '見出し', 'en' => 'Title'];

        $this->assertSame($map, $this->service->formatForAdminWire($map));
    }

    /** 公開多言語 OFF 時は訪問者 locale に関わらず ja フォールバックで解決する */
    public function test_resolve_string_uses_ja_when_disabled(): void
    {
        $stored = ['ja' => '日本語', 'en' => 'English'];

        $this->assertSame('日本語', $this->service->resolveString($stored, 'en'));
        $this->assertSame('日本語', $this->service->resolveString($stored, 'ja'));
    }

    /** 管理表示ラベルは Admin locale（app locale）を優先する */
    public function test_resolve_for_admin_locale_uses_app_locale_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = ['ja' => '日本語', 'en' => 'English'];
        app()->setLocale('en');

        $this->assertSame('English', $this->service->resolveForAdminLocale($stored));

        app()->setLocale('ja');
        $this->assertSame('日本語', $this->service->resolveForAdminLocale($stored));
    }

    /** 公開多言語 OFF 時の管理表示ラベルは主言語解決と同じ */
    public function test_resolve_for_admin_locale_uses_primary_when_disabled(): void
    {
        $stored = ['ja' => '日本語', 'en' => 'English'];
        app()->setLocale('en');

        $this->assertSame('日本語', $this->service->resolveForAdminLocale($stored));
    }

    /** 主言語とフォールバックが異なるとき、訪問者 locale 未入力はフォールバックへ落ちる */
    public function test_resolve_string_falls_back_to_configured_fallback_locale(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'en',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = ['ja' => '日本語', 'en' => ''];

        $this->assertSame('日本語', $this->service->resolveString($stored, 'en'));
    }

    /** 訪問者 locale とフォールバックが空のとき、残った locale の非空値を返す */
    public function test_resolve_string_uses_first_non_empty_when_locale_and_fallback_missing(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'en',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = ['ja' => '日本語のみ'];

        $this->assertSame('日本語のみ', $this->service->resolveString($stored, 'en'));
    }

    /** 空文字だけのマップは null として解決する */
    public function test_resolve_string_returns_null_for_empty_map_values(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $this->assertNull($this->service->resolveString(['ja' => '', 'en' => ''], 'en'));
        $this->assertNull($this->service->resolveString(null, 'en'));
    }

    /** 保存正規化は無効 locale タグと空値を捨てる（許可 locale の検証は FormRequest 側） */
    public function test_normalize_for_storage_skips_invalid_locale_tags(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $this->assertSame(
            ['ja' => '日本語'],
            $this->service->normalizeForStorage(['ja' => '日本語', 'a' => 'x', '' => 'y']),
        );
        $this->assertSame(
            ['ja' => '', 'en' => ''],
            $this->service->normalizeForStorage(['ja' => '', 'en' => '']),
        );
    }

    /** 公開多言語 OFF では主言語だけ更新し、既存の他言語を残す */
    public function test_preserve_existing_locales_keeps_non_primary_when_disabled(): void
    {
        $preserved = $this->service->preserveExistingLocalesWhenDisabled(
            ['ja' => '更新した日本語'],
            ['ja' => '古い日本語', 'en' => 'English'],
        );

        $this->assertSame(
            ['ja' => '更新した日本語', 'en' => 'English'],
            $preserved,
        );
    }

    /** null は共有処理のまま列を空にする。投稿の空欄は呼び出し側で空文字にする */
    public function test_preserve_existing_locales_returns_null_when_incoming_is_null(): void
    {
        $this->assertNull($this->service->preserveExistingLocalesWhenDisabled(
            null,
            ['ja' => '日本語', 'en' => 'English'],
        ));
    }

    /** 公開多言語 ON では送られたマップをそのまま返す */
    public function test_preserve_existing_locales_returns_incoming_when_enabled(): void
    {
        $this->enablePublicI18n();

        $this->assertSame(
            ['ja' => '日本語だけ'],
            $this->service->preserveExistingLocalesWhenDisabled(
                ['ja' => '日本語だけ'],
                ['ja' => '古い日本語', 'en' => 'English'],
            ),
        );
    }
}
