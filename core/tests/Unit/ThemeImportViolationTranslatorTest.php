<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportViolationTranslator;
use Tests\TestCase;

/** テーマ取込 violation 翻訳 */
final class ThemeImportViolationTranslatorTest extends TestCase
{
    private ThemeImportViolationTranslator $translator;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->translator = new ThemeImportViolationTranslator;
    }

    /** 機械可読コードを現在ロケールで翻訳する */
    public function test_translates_structured_violation(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"list_map.empty_template","fileName":"page.article-list.html","slotId":"articles"}',
        );

        self::assertStringContainsString('page.article-list.html', $message);
        self::assertStringContainsString('articles', $message);
        self::assertStringNotContainsString('SHOCOTTE_VIOLATION', $message);
    }

    /** フォント警告を現在ロケールで翻訳する */
    public function test_translates_font_warning(): void
    {
        app()->setLocale('ja');

        $messages = $this->translator->translateWarningList([
            'SHOCOTTE_WARNING:{"code":"font.not_in_google_fonts","family":"Not A Real Font"}',
        ]);

        self::assertCount(1, $messages);
        self::assertStringContainsString('Not A Real Font', $messages[0]);
        self::assertStringContainsString('公開サイトは部品 HTML', $messages[0]);
        self::assertStringNotContainsString('SHOCOTTE_WARNING', $messages[0]);
        self::assertStringNotContainsString('next/font', $messages[0]);
    }

    /** 英語ロケールでは警告も英語になる */
    public function test_translates_font_warning_in_english_locale(): void
    {
        app()->setLocale('en');

        $messages = $this->translator->translateWarningList([
            'SHOCOTTE_WARNING:{"code":"font.not_in_google_fonts","family":"Not A Real Font"}',
        ]);

        self::assertSame(
            'The font “Not A Real Font” could not be loaded during import. The public site will keep the font-sans value from the part HTML.',
            $messages[0],
        );
    }

    /** 製品文言と strings の重複は警告として翻訳する */
    public function test_translates_strings_product_ui_duplicate_warning(): void
    {
        app()->setLocale('ja');

        $messages = $this->translator->translateWarningList([
            'SHOCOTTE_WARNING:{"code":"i18n.strings_product_ui_duplicate","fieldLabel":"strings.memberLogin.title","locale":"ja"}',
        ]);

        self::assertCount(1, $messages);
        self::assertStringContainsString('strings.memberLogin.title', $messages[0]);
        self::assertStringContainsString('取り込みは完了しました', $messages[0]);
        self::assertStringNotContainsString('SHOCOTTE_WARNING', $messages[0]);
    }

    /** TOP articles 枠の直書き見出し violation を翻訳する */
    public function test_translates_home_articles_chrome_needs_key_violation(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"i18n.home_articles_chrome_needs_key","fileName":"page.home.html","keyword":"公開中のストーリー"}',
        );

        self::assertStringContainsString('page.home.html', $message);
        self::assertStringContainsString('公開中のストーリー', $message);
        self::assertStringContainsString('data-shocotte-i18n-key', $message);
        self::assertStringNotContainsString('SHOCOTTE_VIOLATION', $message);
    }

    /** list-map の bind 不足コードを翻訳する */
    public function test_translates_list_map_missing_bind_violation(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"list_map.missing_bind","fileName":"page.home.html","slotId":"articles","bindKey":"article.title"}',
        );

        self::assertStringContainsString('page.home.html', $message);
        self::assertStringContainsString('article.title', $message);
        self::assertStringContainsString('articles', $message);
    }

    /** 英語ロケールでは英語文言になる */
    public function test_translates_in_english_locale(): void
    {
        app()->setLocale('en');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"import.no_recognized_parts"}',
        );

        self::assertSame(
            'No recognized theme part HTML files were found in the input folder.',
            $message,
        );
    }

    /** 未知の生文字列は unknown フォールバック */
    public function test_falls_back_for_legacy_plain_text(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne('lint failed');

        self::assertStringContainsString('lint failed', $message);
        self::assertStringContainsString('取り込みエラー', $message);
    }

    /** フッターリンク列 violation を翻訳する */
    public function test_translates_footer_link_columns_violation(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"footer_link_columns.empty_template","fileName":"layout.shell.html","slotId":"footer-link-columns"}',
        );

        self::assertStringContainsString('layout.shell.html', $message);
        self::assertStringContainsString('footer-link-columns', $message);
        self::assertStringNotContainsString('SHOCOTTE_VIOLATION', $message);
    }

    /** form-view violation を翻訳する */
    public function test_translates_form_view_violation(): void
    {
        app()->setLocale('ja');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"form_view.missing_part_field","fileName":"page.form.html","slotId":"form-view"}',
        );

        self::assertStringContainsString('page.form.html', $message);
        self::assertStringContainsString('form-part-field', $message);
        self::assertStringNotContainsString('SHOCOTTE_VIOLATION', $message);
    }

    /** bind-src violation を翻訳する */
    public function test_translates_bind_src_unknown_violation(): void
    {
        app()->setLocale('en');

        $message = $this->translator->translateOne(
            'SHOCOTTE_VIOLATION:{"code":"bind_src.unknown","fileName":"page.home.html","bindKey":"settings.unknownImage"}',
        );

        self::assertStringContainsString('page.home.html', $message);
        self::assertStringContainsString('settings.unknownImage', $message);
        self::assertStringNotContainsString('SHOCOTTE_VIOLATION', $message);
    }
}
