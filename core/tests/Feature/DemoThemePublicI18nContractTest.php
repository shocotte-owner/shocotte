<?php

declare(strict_types=1);

namespace Tests\Feature;

use Database\Seeders\Demo\DefaultThemeDemoSeeder;
use Database\Seeders\Demo\DefaultThemeDemoTopSections;
use Database\Seeders\Demo\JournalThemeDemoSeeder;
use Database\Seeders\Demo\JournalThemeDemoTopSections;
use Database\Seeders\DemoContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\ThemeDemoPublicI18nAssertions;
use Tests\TestCase;

/**
 * テーマ別 Demo seeder の公開面 en
 *
 * LanguageSwitcher en 相当は訪問者 locale Cookie。E2E は足さない
 */
final class DemoThemePublicI18nContractTest extends TestCase
{
    use RefreshDatabase;
    use ThemeDemoPublicI18nAssertions;

    /**
     * @return array<string, array{0: class-string, 1: string, 2: string}>
     */
    public static function themeDemoCases(): array
    {
        return [
            'default' => [DefaultThemeDemoSeeder::class, 'Articles', 'Please use the form below to contact us.'],
            'journal' => [JournalThemeDemoSeeder::class, 'Articles', 'Please use the form below to contact us.'],
        ];
    }

    /**
     * @return array<string, array{0: class-string, 1: string}>
     */
    public static function siteDescriptionCases(): array
    {
        return [
            'default' => [
                DefaultThemeDemoSeeder::class,
                'Explore articles, pages, and forms in a clean layout designed for comfortable reading.',
            ],
            'journal' => [
                JournalThemeDemoSeeder::class,
                'An editorial demo site built around thoughtful reading and generous whitespace.',
            ],
        ];
    }

    /**
     * 各テーマの TOP HTML は翻訳文以外のタグ・属性・リンク・メディア・動作を揃える
     */
    public function test_top_section_html_has_equivalent_ja_and_en_structure(): void
    {
        $this->assertTopSectionHtmlHasEquivalentLocaleStructure(
            'default',
            DefaultThemeDemoTopSections::buildJson(),
        );
        $this->assertTopSectionHtmlHasEquivalentLocaleStructure(
            'journal',
            JournalThemeDemoTopSections::buildJson('/storage/journal-masthead.jpg'),
        );
    }

    /**
     * 公開言語 en では各テーマ固有の英語サイト説明を返す
     *
     * @param class-string $seederClass
     * @param string       $expected    期待する英語サイト説明
     */
    #[DataProvider('siteDescriptionCases')]
    public function test_theme_demo_public_settings_use_english_site_description(
        string $seederClass,
        string $expected,
    ): void {
        $this->seed(DemoContentSeeder::class);
        $this->seed($seederClass);

        $this->getJsonWithVisitorLocale('/api/settings', 'en')
            ->assertOk()
            ->assertJsonPath('siteDescription', $expected);
    }

    /**
     * 各テーマデモで en 訪問時、親一覧・お問い合わせが seeder の en になる
     *
     * @param class-string $seederClass         テーマ Demo seeder
     * @param string       $articlesEn          親 /articles 見出し（en）
     * @param string       $contactBodyEnNeedle お問い合わせ本文に含まれる en 断片
     */
    #[DataProvider('themeDemoCases')]
    public function test_theme_demo_public_resolve_uses_seeder_en(
        string $seederClass,
        string $articlesEn,
        string $contactBodyEnNeedle,
    ): void {
        $this->seed(DemoContentSeeder::class);
        $this->seed($seederClass);

        $this->getJsonWithVisitorLocale('/api/public/resolve/articles', 'en')
            ->assertOk()
            ->assertJsonPath('kind', 'articles_hub')
            ->assertJsonPath('data.title', $articlesEn);

        $contact = $this->getJsonWithVisitorLocale('/api/public/resolve/contact', 'en')
            ->assertOk()
            ->assertJsonPath('kind', 'form')
            ->assertJsonPath('data.title', 'Contact')
            ->assertJsonPath('data.parts.0.label', 'Name')
            ->assertJsonPath('data.parts.3.options.0', 'Search engine')
            ->assertJsonPath(
                'data.successMessage',
                'Thank you. We have received your message and will respond shortly.',
            );

        self::assertStringContainsString(
            $contactBodyEnNeedle,
            (string) $contact->json('data.body'),
        );
    }
}
