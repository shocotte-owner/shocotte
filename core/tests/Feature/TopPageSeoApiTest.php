<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\RoleSlug;
use App\Enums\TopSectionsSettingKey;
use App\Enums\Visibility;
use App\Models\Page;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** TOP 専用 SEO 設定 */
final class TopPageSeoApiTest extends TestCase
{
    use RefreshDatabase;

    /** 管理保存した TOP SEO が公開 top API に載る */
    public function test_public_top_returns_saved_meta_in_sections_mode(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => '検索用タイトル',
                'topMetaDescription' => '検索用説明',
            ],
        ])->assertOk();

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonPath('data.metaTitle', '検索用タイトル')
            ->assertJsonPath('data.metaDescription', '検索用説明');
    }

    /** 公開多言語 ON 時は TOP meta を locale マップで保存し、訪問者 locale で解決する */
    public function test_public_top_resolves_translatable_meta_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => json_encode([
                    'ja' => '日本語タイトル',
                    'en' => 'English Title',
                ], JSON_THROW_ON_ERROR),
                'topMetaDescription' => json_encode([
                    'ja' => '日本語説明',
                    'en' => 'English Description',
                ], JSON_THROW_ON_ERROR),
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
            ->assertJsonPath('data.metaTitle', 'English Title')
            ->assertJsonPath('data.metaDescription', 'English Description');

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('data.metaTitle', '日本語タイトル')
            ->assertJsonPath('data.metaDescription', '日本語説明');
    }

    /** 公開多言語 OFF 時は非主言語のみの TOP meta JSON を拒否する */
    public function test_admin_rejects_non_primary_top_meta_locale_map_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => json_encode(['en' => 'English only'], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topMetaTitle']);
    }

    /** page モードでは TOP 専用 meta を API に載せない */
    public function test_public_top_omits_top_meta_in_page_mode(): void
    {
        Setting::updateOrCreate(
            ['key' => TopSectionsSettingKey::MetaTitle->value],
            ['value' => '無視される TOP title', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => TopSectionsSettingKey::MetaDescription->value],
            ['value' => '無視される TOP description', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => TopSectionsSettingKey::Display->value],
            ['value' => 'page', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => TopSectionsSettingKey::Slug->value],
            ['value' => 'about', 'public_visible' => true],
        );

        Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'title' => 'About Us',
            'meta_title' => 'ページ title',
            'meta_description' => 'ページ description',
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'page')
            ->assertJsonPath('data.page.metaTitle', 'ページ title')
            ->assertJsonPath('data.page.metaDescription', 'ページ description')
            ->assertJsonMissingPath('data.metaTitle')
            ->assertJsonMissingPath('data.metaDescription');
    }

    /** 255 文字超の TOP meta title は保存できない */
    public function test_admin_rejects_top_meta_title_over_255(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => str_repeat('a', 256),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topMetaTitle']);
    }

    /**
     * テーマ切替で TOP SEO も archive 往復する
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合
     */
    public function test_theme_switch_round_trips_top_meta_archives(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => 'default SEO title',
                'topMetaDescription' => 'default SEO description',
            ],
        ])->assertOk();

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'topMetaTitle' => 'journal SEO title',
                'topMetaDescription' => 'journal SEO description',
            ],
        ])->assertOk();

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'default'],
        ])->assertOk();

        self::assertSame('default SEO title', $this->liveSetting(TopSectionsSettingKey::MetaTitle));
        self::assertSame('default SEO description', $this->liveSetting(TopSectionsSettingKey::MetaDescription));

        $journalArchive = $this->topLayoutArchive()->find('journal');
        self::assertNotNull($journalArchive);
        self::assertSame('journal SEO title', $journalArchive->topMetaTitle);
        self::assertSame('journal SEO description', $journalArchive->topMetaDescription);

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();

        self::assertSame('journal SEO title', $this->liveSetting(TopSectionsSettingKey::MetaTitle));
        self::assertSame('journal SEO description', $this->liveSetting(TopSectionsSettingKey::MetaDescription));
    }

    /**
     * ライブ設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveSetting(TopSectionsSettingKey $key): mixed
    {
        return $this->getJson('/api/settings')->assertOk()->json(match ($key) {
            TopSectionsSettingKey::MetaTitle => 'topMetaTitle',
            TopSectionsSettingKey::MetaDescription => 'topMetaDescription',
            default => throw new InvalidArgumentException("Unsupported key: {$key->value}"),
        });
    }

    /**
     * TOP アーカイブ Service
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合
     */
    private function topLayoutArchive(): ThemeTopLayoutArchiveService
    {
        return $this->app->make(ThemeTopLayoutArchiveService::class);
    }
}
