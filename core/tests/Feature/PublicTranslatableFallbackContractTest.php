<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Enums\ContentStatus;
use App\Enums\RoleSlug;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 記事・固定ページ・フォーム・TOP・ナビ・フッター・会員規約 HTML の translatable フォールバック契約
 *
 * 主言語 / public_fallback_locale / 訪問者 locale の解決を公開 API で横断固定する
 */
final class PublicTranslatableFallbackContractTest extends TestCase
{
    use RefreshDatabase;

    /**
     * 主言語 en・フォールバック ja の公開多言語を有効化する
     */
    private function enableEnPrimaryJaFallback(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'en',
            'public_fallback_locale' => 'ja',
        ]);
    }

    /**
     * 訪問者 Cookie 付き GET
     *
     * @param string $uri    リクエスト URI
     * @param string $locale Cookie locale
     */
    private function getJsonWithVisitorLocale(string $uri, string $locale): TestResponse
    {
        return $this->call(
            'GET',
            $uri,
            [],
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /** 訪問者 locale 未入力時は public_fallback_locale へ落ちる（記事 title） */
    public function test_public_article_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();

        $article = Article::factory()->create([
            'slug' => 'fallback-article',
            'title' => ['ja' => '日本語記事', 'en' => ''],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJsonWithVisitorLocale('/api/articles/'.$article->slug, 'en')
            ->assertOk()
            ->assertJsonPath('title', '日本語記事');
    }

    /** 訪問者 locale 未入力時は public_fallback_locale へ落ちる（固定ページ resolve） */
    public function test_public_page_resolve_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();

        Page::factory()->create([
            'slug' => 'fallback-page',
            'page_type' => 'normal',
            'title' => ['ja' => '日本語ページ', 'en' => ''],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJsonWithVisitorLocale('/api/public/resolve/fallback-page', 'en')
            ->assertOk()
            ->assertJsonPath('data.title', '日本語ページ');
    }

    /** 訪問者 locale 未入力時は public_fallback_locale へ落ちる（フォーム） */
    public function test_public_form_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();

        $form = Page::factory()->create([
            'slug' => 'fallback-form',
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'success_message' => ['ja' => '日本語完了', 'en' => ''],
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => ['ja' => 'メール', 'en' => ''],
                    'required' => true,
                ],
            ],
        ]);

        $this->getJsonWithVisitorLocale('/api/forms/'.$form->slug, 'en')
            ->assertOk()
            ->assertJsonPath('successMessage', '日本語完了')
            ->assertJsonPath('parts.0.label', 'メール');
    }

    /**
     * 訪問者 locale 未入力時は public_fallback_locale へ落ちる（TOP meta / bodyHtml）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_top_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => json_encode(['ja' => '日本語タイトル', 'en' => ''], JSON_THROW_ON_ERROR),
                'topMetaDescription' => json_encode(['ja' => '日本語説明', 'en' => ''], JSON_THROW_ON_ERROR),
                'topSections' => json_encode([
                    [
                        'id' => 'html-fallback',
                        'type' => 'html',
                        'bodyHtml' => ['ja' => '<p>日本語 HTML</p>', 'en' => ''],
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $response = $this->getJsonWithVisitorLocale('/api/public/top', 'en')->assertOk();

        $response->assertJsonPath('data.metaTitle', '日本語タイトル')
            ->assertJsonPath('data.metaDescription', '日本語説明')
            ->assertJsonPath('sections.0.bodyHtml', '<p>日本語 HTML</p>');
    }

    /** Cookie 未設定時は主言語を優先し、未入力ならフォールバックへ落ちる */
    public function test_public_resources_use_primary_then_fallback_without_cookie(): void
    {
        $this->enableEnPrimaryJaFallback();

        $articleEn = Article::factory()->create([
            'slug' => 'primary-en-article',
            'title' => ['ja' => '', 'en' => 'English primary'],
            'visibility' => Visibility::Public->value,
        ]);
        $articleJa = Article::factory()->create([
            'slug' => 'primary-en-fallback-ja',
            'title' => ['ja' => '日本語のみ', 'en' => ''],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/articles/'.$articleEn->slug)
            ->assertOk()
            ->assertJsonPath('title', 'English primary');

        $this->getJson('/api/articles/'.$articleJa->slug)
            ->assertOk()
            ->assertJsonPath('title', '日本語のみ');
    }

    /** 未登録 Cookie locale は主言語として解決し、未入力ならフォールバックへ落ちる */
    public function test_invalid_visitor_cookie_resolves_like_primary_locale(): void
    {
        $this->enableEnPrimaryJaFallback();

        $article = Article::factory()->create([
            'slug' => 'invalid-cookie-article',
            'title' => ['ja' => '日本語フォールバック', 'en' => ''],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJsonWithVisitorLocale('/api/articles/'.$article->slug, 'fr')
            ->assertOk()
            ->assertJsonPath('title', '日本語フォールバック');
    }

    /** 公開多言語 OFF 時は訪問者 Cookie を無視し ja へ正規化した 1 値だけ返す */
    public function test_public_i18n_disabled_ignores_visitor_cookie_for_content(): void
    {
        $article = Article::factory()->create([
            'slug' => 'disabled-i18n-article',
            'title' => ['ja' => '日本語のみ', 'en' => 'English ignored'],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJsonWithVisitorLocale('/api/articles/'.$article->slug, 'en')
            ->assertOk()
            ->assertJsonPath('title', '日本語のみ');
    }

    /** 登録外 locale キーの translatable マップは保存できない（記事） */
    public function test_admin_article_rejects_unregistered_locale_in_title_map(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/articles', [
            'title' => ['ja' => '日本語', 'fr' => 'French'],
            'slug' => 'fr-locale-title',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    /** translatable 入力の snake Wire キーは無視される（camel のみ受理） */
    public function test_admin_article_ignores_snake_translatable_wire_key(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/articles', [
            'title' => 'Plain',
            'slug' => 'snake-body',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'body_html' => ['ja' => '<p>ignored</p>'],
        ])->assertCreated();

        $article = Article::query()->where('slug', 'snake-body')->firstOrFail();
        $this->assertNull($article->body);
    }

    /** 空マップは null として公開 API に載らない（任意 excerpt） */
    public function test_public_article_returns_null_for_empty_translatable_map(): void
    {
        $this->enableEnPrimaryJaFallback();

        $article = Article::factory()->create([
            'slug' => 'empty-excerpt',
            'excerpt' => ['ja' => '', 'en' => ''],
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJsonWithVisitorLocale('/api/articles/'.$article->slug, 'en')
            ->assertOk()
            ->assertJsonPath('excerpt', null);
    }

    /**
     * 訪問者 locale 未入力時は public_fallback_locale へ落ちる（ナビ label）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_nav_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'navItems' => json_encode([
                    [
                        'type' => 'link',
                        'label' => ['ja' => '日本語ナビ', 'en' => ''],
                        'href' => '/',
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $enNav = json_decode(
            (string) $this->getJsonWithVisitorLocale('/api/settings', 'en')
                ->assertOk()
                ->json('navItems'),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('日本語ナビ', $enNav[0]['label']);
    }

    /**
     * 訪問者 locale 未入力時は public_fallback_locale へ落ちる（フッター）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_footer_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterDescriptionHtml' => json_encode([
                    'ja' => '<p>日本語説明</p>',
                    'en' => '',
                ], JSON_THROW_ON_ERROR),
                'siteFooterLinkColumns' => json_encode([
                    [
                        'title' => ['ja' => '日本語列', 'en' => ''],
                        'links' => [
                            [
                                'label' => ['ja' => '日本語リンク', 'en' => ''],
                                'href' => '/contact',
                            ],
                        ],
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('<p>日本語説明</p>', $en['siteFooterDescriptionHtml']);

        $columns = json_decode(
            (string) $en['siteFooterLinkColumns'],
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('日本語列', $columns[0]['title']);
        self::assertSame('日本語リンク', $columns[0]['links'][0]['label']);
    }

    /**
     * 訪問者 locale 未入力時は public_fallback_locale へ落ちる（会員規約 HTML）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_member_legal_html_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => json_encode([
                    'ja' => '<p>日本語プライバシー</p>',
                    'en' => '',
                ], JSON_THROW_ON_ERROR),
                'memberRegistrationTermsHtml' => json_encode([
                    'ja' => '<p>日本語規約</p>',
                    'en' => '',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('<p>日本語プライバシー</p>', $en['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>日本語規約</p>', $en['memberRegistrationTermsHtml']);
    }

    /**
     * en に本文があるときは訪問者 en で ja 本文にフォールバックしない（会員規約 HTML）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_member_legal_html_does_not_fallback_when_visitor_locale_filled(): void
    {
        $this->enableEnPrimaryJaFallback();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => json_encode([
                    'ja' => '<p>日本語プライバシー</p>',
                    'en' => '<p>English privacy</p>',
                ], JSON_THROW_ON_ERROR),
                'memberRegistrationTermsHtml' => json_encode([
                    'ja' => '<p>日本語規約</p>',
                    'en' => '<p>English terms</p>',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('<p>English privacy</p>', $en['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>English terms</p>', $en['memberRegistrationTermsHtml']);
        self::assertStringNotContainsString('日本語プライバシー', (string) $en['memberRegistrationPrivacyHtml']);
    }

    /** 訪問者 locale 未入力時は public_fallback_locale へ落ちる（記事 categoryLabel） */
    public function test_public_article_category_label_falls_back_to_fallback_locale(): void
    {
        $this->enableEnPrimaryJaFallback();

        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => ''],
            'slug' => 'fallback-category-label',
        ]);
        $article = Article::factory()->create([
            'visibility' => Visibility::Public->value,
        ]);
        $article->categories()->sync([$category->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', '日本語カテゴリ');
    }

    /**
     * en 名称があるとき訪問者 en で ja 名称にフォールバックしない（categoryLabel）
     */
    public function test_public_article_category_label_does_not_fallback_when_visitor_locale_filled(): void
    {
        $this->enableEnPrimaryJaFallback();

        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => 'English Category'],
            'slug' => 'en-primary-category-label',
        ]);
        $article = Article::factory()->create([
            'visibility' => Visibility::Public->value,
        ]);
        $article->categories()->sync([$category->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'English Category');
    }
}
