<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\ContentStatus;
use App\Enums\RoleSlug;
use App\Enums\TopSectionsSettingKey;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use App\Models\ThemeTopLayoutArchive;
use App\Models\User;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * TOP セクション設定と公開 TOP API の共存契約
 */
final class PublicTopSectionsApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** GET /api/settings に topSections が空配列 JSON で含まれる */
    public function test_public_settings_exposes_empty_top_sections(): void
    {
        $json = $this->getJson('/api/settings')->assertOk()->json();

        self::assertArrayHasKey('topSections', $json);
        self::assertSame('[]', $json['topSections']);
        self::assertSame('sections', $json['topPageDisplay']);
        self::assertSame('', $json['topPageSlug']);
    }

    /** 公開 TOP は sections モードで、既定のセクションは空配列 */
    public function test_public_top_keeps_mode_and_exposes_empty_sections(): void
    {
        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonPath('sections', []);
    }

    /** 管理者がセクションを保存すると公開 TOP の sections に載る。テーマ未変更ならアーカイブは書かない */
    public function test_admin_can_save_top_sections_and_public_top_reflects(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $sections = [
            [
                'id' => 'html-1',
                'type' => 'html',
                'bodyHtml' => '<p>自由な HTML</p>',
            ],
            [
                'id' => 'news-1',
                'type' => 'articles',
                'limit' => 5,
            ],
        ];
        $encoded = json_encode($sections, JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => $encoded,
            ],
        ])->assertOk();

        $settings = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame($encoded, $settings['topSections']);

        $top = $this->getJson('/api/public/top')->assertOk();
        $top->assertJsonPath('mode', 'sections');
        $top->assertJsonPath('sections.0.type', 'html');
        $top->assertJsonPath('sections.0.bodyHtml', '<p>自由な HTML</p>');
        $top->assertJsonPath('sections.1.type', 'articles');
        $top->assertJsonCount(1, 'sections.1.articles.data');
        $top->assertJsonCount(1, 'data.articles.data');

        self::assertSame(0, ThemeTopLayoutArchive::query()->count());
    }

    /** articles の limit が公開 TOP の件数に効く
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_top_articles_section_limit_caps_public_top_count(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        Article::factory()->count(8)->create(['visibility' => Visibility::Public->value]);

        $encoded = json_encode([
            ['id' => 'news-1', 'type' => 'articles', 'limit' => 5],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => $encoded,
            ],
        ])->assertOk();

        $top = $this->getJson('/api/public/top')->assertOk();
        $top->assertJsonCount(5, 'data.articles.data');
        $top->assertJsonCount(5, 'sections.0.articles.data');
        $top->assertJsonPath('data.articles.perPage', 5);
    }

    /** 許可外の limit は保存できない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_top_articles_section_rejects_invalid_limit(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode([
                    ['id' => 'news-1', 'type' => 'articles', 'limit' => 0],
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['settings.topSections']);
    }

    /** TOP html の class 付き section は保存後も残る
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_top_html_section_keeps_class_on_save(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $bodyHtml = '<section class="bg-gradient-to-br from-slate-900 via-slate-800 to-accent"><h1>Hero</h1></section>';
        $encoded = json_encode([
            [
                'id' => 'html-class-1',
                'type' => 'html',
                'bodyHtml' => $bodyHtml,
            ],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => $encoded,
            ],
        ])->assertOk();

        $settings = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame($encoded, $settings['topSections']);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('sections.0.bodyHtml', $bodyHtml);
    }

    /** 公開多言語 ON 時は bodyHtml locale マップを保存し、訪問者 locale で解決する */
    public function test_public_top_resolves_translatable_body_html_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $sections = [
            [
                'id' => 'html-i18n',
                'type' => 'html',
                'bodyHtml' => [
                    'ja' => '<p>日本語 HTML</p>',
                    'en' => '<p>English HTML</p>',
                ],
            ],
        ];

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode($sections, JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $this->call(
            'GET',
            '/api/public/top',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertOk()
            ->assertJsonPath('sections.0.bodyHtml', '<p>English HTML</p>');

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('sections.0.bodyHtml', '<p>日本語 HTML</p>');
    }

    /** 公開多言語 OFF でも public_locales に載る言語の bodyHtml は受け入れる（取込と同じ）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_top_sections_accepts_declared_locales_when_i18n_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => [
                            'ja' => '<p>日本語</p>',
                            'en' => '<p>English</p>',
                        ],
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $stored = $this->getJson('/api/settings')->assertOk()->json('topSections');
        self::assertStringContainsString('English', (string) $stored);
    }

    /** public_locales に無い言語の bodyHtml は拒否し、許可外である旨を返す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_top_sections_rejects_undeclared_body_html_locale_with_clear_message(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Locales->value => 'ja',
        ]);

        $response = $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => [
                            'ja' => '<p>日本語</p>',
                            'en' => '<p>English</p>',
                        ],
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topSections']);

        $errors = $response->json('errors');
        self::assertIsArray($errors);
        $messages = $errors['settings.topSections'] ?? null;
        self::assertIsArray($messages);
        self::assertNotSame([], $messages);
        self::assertStringContainsString('en', (string) $messages[0]);
        self::assertStringNotContainsString('文字列にしてください', (string) $messages[0]);
    }

    /** hero type は 422 で保存されない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_top_sections_rejects_hero_type(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode([
                    [
                        'id' => 'hero-1',
                        'type' => 'hero',
                        'badge' => '',
                        'heading' => '見出し',
                        'lead' => '',
                        'image' => '',
                        'ctaPrimaryLabel' => '',
                        'ctaPrimaryHref' => '',
                        'ctaSecondaryLabel' => '',
                        'ctaSecondaryHref' => '',
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topSections']);

        self::assertSame('[]', $this->getJson('/api/settings')->assertOk()->json('topSections'));
    }

    /** 未知 type は 422 で保存されない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_top_sections_rejects_unknown_type(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => json_encode([
                    ['id' => 'x', 'type' => 'features'],
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topSections']);

        self::assertSame('[]', $this->getJson('/api/settings')->assertOk()->json('topSections'));
    }

    /** オブジェクト JSON は配列ではないので 422 */
    public function test_admin_top_sections_rejects_object_json(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => '{"type":"html"}',
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topSections']);
    }

    /** 固定ページ表示を保存すると公開 TOP が page モードになる */
    public function test_admin_can_set_top_to_published_page(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'title' => 'About Us',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ]);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topPageDisplay' => 'page',
                'topPageSlug' => 'about',
            ],
        ])->assertOk();

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'page')
            ->assertJsonPath('data.page.slug', 'about')
            ->assertJsonPath('data.page.title', 'About Us')
            ->assertJsonPath('sections', []);
    }

    /** 旧 top_page_display=article の一括保存は sections に直す */
    public function test_admin_remaps_legacy_article_top_page_display_on_save(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topPageDisplay' => 'article',
            ],
        ])->assertOk();

        self::assertSame(
            'sections',
            $this->getJson('/api/settings')->assertOk()->json('topPageDisplay'),
        );
    }

    /** 未公開 slug は保存 422 */
    public function test_admin_rejects_unpublished_top_page_slug(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        Page::factory()->create([
            'slug' => 'draft-about',
            'page_type' => 'normal',
            'status' => ContentStatus::Draft,
            'visibility' => Visibility::Public->value,
        ]);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topPageDisplay' => 'page',
                'topPageSlug' => 'draft-about',
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topPageSlug']);
    }

    /**
     * テーマ切替で旧ライブを退避し、往復で本文・順・articles 有無が戻る
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_theme_switch_round_trips_top_layout_archives(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        $defaultJson = $this->sectionsJson([
            ['id' => 'imported-html-1', 'type' => 'html', 'bodyHtml' => '<section>default-1</section>'],
            ['id' => 'imported-articles-1', 'type' => 'articles'],
            ['id' => 'imported-html-2', 'type' => 'html', 'bodyHtml' => '<section>default-2</section>'],
        ]);
        $journalJson = $this->sectionsJson([
            ['id' => 'imported-html-1', 'type' => 'html', 'bodyHtml' => '<section>journal-only</section>'],
        ]);

        $this->putJson('/api/admin/settings', [
            'settings' => ['topSections' => $defaultJson],
        ])->assertOk();
        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();
        $this->putJson('/api/admin/settings', [
            'settings' => ['topSections' => $journalJson],
        ])->assertOk();
        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'default'],
        ])->assertOk();

        self::assertSame($defaultJson, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertSame($journalJson, $this->archiveSections('journal'));

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();

        self::assertSame($journalJson, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertSame($defaultJson, $this->archiveSections('default'));
        self::assertStringNotContainsString('default-1', (string) $this->liveSetting(TopSectionsSettingKey::Sections));
    }

    /**
     * アーカイブ無しテーマへ切替するとライブは空。前テーマの HTML は残らない
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_theme_switch_to_missing_archive_clears_live_top(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        $previous = $this->sectionsJson([
            ['id' => 'html-prev', 'type' => 'html', 'bodyHtml' => '<p>前テーマ本文</p>'],
        ]);
        Page::factory()->create([
            'slug' => 'about-missing',
            'page_type' => 'normal',
            'title' => 'About',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ]);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topSections' => $previous,
                'topPageDisplay' => 'page',
                'topPageSlug' => 'about-missing',
            ],
        ])->assertOk();

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();

        self::assertSame('[]', $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertSame('sections', $this->liveSetting(TopSectionsSettingKey::Display));
        self::assertSame('', $this->liveSetting(TopSectionsSettingKey::Slug));
        self::assertStringNotContainsString('前テーマ本文', (string) $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertSame($previous, $this->archiveSections('default'));
        self::assertNull($this->topLayoutArchive()->find('journal'));
        self::assertNotSame(
            (app(TopSectionsService::class))->demoHtmlAndArticlesJson(
                ['ja' => 'Shocotte', 'en' => 'Shocotte'],
                ['ja' => '汎用 CMS', 'en' => 'A general-purpose CMS'],
            ),
            $this->liveSetting(TopSectionsSettingKey::Sections),
        );
    }

    /**
     * TOP セクション JSON
     *
     * @param  list<array<string, mixed>> $sections セクション
     *
     * @throws JsonException JSON encode failed.
     */
    private function sectionsJson(array $sections): string
    {
        return json_encode($sections, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * ライブ設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveSetting(TopSectionsSettingKey $key): mixed
    {
        return $this->getJson('/api/settings')->assertOk()->json(match ($key) {
            TopSectionsSettingKey::Sections => 'topSections',
            TopSectionsSettingKey::Display => 'topPageDisplay',
            TopSectionsSettingKey::Slug => 'topPageSlug',
        });
    }

    /**
     * アーカイブ中の top_sections
     *
     * @param string $themeSlug テーマ
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    private function archiveSections(string $themeSlug): ?string
    {
        return $this->topLayoutArchive()->find($themeSlug)?->topSections;
    }

    /** TOP アーカイブ Service
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    private function topLayoutArchive(): ThemeTopLayoutArchiveService
    {
        return $this->app->make(ThemeTopLayoutArchiveService::class);
    }
}
