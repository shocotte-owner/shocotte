<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Process;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * TOP 設定 API（top.manage）の認可とキー境界
 */
final class AdminTopSettingsApiTest extends TestCase
{
    use RefreshDatabase;

    /** 編集者は TOP 設定を読める */
    public function test_editor_can_list_top_settings(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $response = $this->getJson('/api/admin/top-settings')->assertOk();
        $keys = collect($response->json())->pluck('key')->all();

        $this->assertContains('topSections', $keys);
        $this->assertContains('topPageDisplay', $keys);
        $this->assertNotContains('siteName', $keys);
    }

    /** 編集者は TOP キーを保存できる */
    public function test_editor_can_update_top_settings(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->putJson('/api/admin/top-settings', [
            'settings' => [
                'topMetaTitle' => '編集者のタイトル',
                'topPageDisplay' => 'sections',
            ],
        ])->assertOk();

        $this->assertSame(
            '編集者のタイトル',
            Setting::query()->where('key', TopSectionsSettingKey::MetaTitle->value)->value('value'),
        );
    }

    /** 編集者はサイト設定一式 API に入れない */
    public function test_editor_cannot_access_full_settings_api(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/settings')->assertForbidden();
        $this->putJson('/api/admin/settings', [
            'settings' => ['siteName' => 'hijack'],
        ])->assertForbidden();
    }

    /** TOP API にサイト設定キーを混ぜると拒否 */
    public function test_top_settings_reject_non_top_keys(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->putJson('/api/admin/top-settings', [
            'settings' => [
                'topMetaTitle' => 'ok',
                'siteName' => 'nope',
            ],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['settings.siteName']);

        $this->assertNull(
            Setting::query()->where('key', 'site_name')->where('value', 'nope')->first(),
        );
    }

    /** 会員は TOP 設定 API に入れない */
    public function test_customer_cannot_access_top_settings(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Customer->value]));

        $this->getJson('/api/admin/top-settings')->assertForbidden();
    }

    /** 管理者は TOP API も使える */
    public function test_admin_can_update_via_top_settings(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/top-settings', [
            'settings' => [
                'topMetaDescription' => '管理者説明',
            ],
        ])->assertOk();
    }

    /** 未生成 class は TOP API とサイト設定 API のどちらでも拒否し既存値を残す */
    public function test_rejects_undefined_css_without_changing_existing_top(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $before = '[{"id":"old","type":"html","bodyHtml":"<p>before</p>"}]';
        $this->app->make(SettingWriteService::class)->saveValues(['top_sections' => $before]);
        $sections = json_encode([
            ['id' => 'new', 'type' => 'html', 'bodyHtml' => ['ja' => '<p class="flex">ja</p>', 'en' => '<p class="only-live-top">en</p>']],
        ], JSON_THROW_ON_ERROR);

        foreach (['/api/admin/top-settings', '/api/admin/settings'] as $path) {
            $this->putJson($path, ['settings' => ['topSections' => $sections, 'topMetaTitle' => 'changed']])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['settings.topSections.new.en'])
                ->assertSee('only-live-top')
                ->assertSee('new')
                ->assertSee('en');
            self::assertSame($before, Setting::query()->where('key', 'top_sections')->value('value'));
            self::assertNotSame('changed', Setting::query()->where('key', 'top_meta_title')->value('value'));
        }
    }

    /** エスケープ対象文字と全言語の有効な class を保存できる */
    public function test_accepts_multilingual_html_with_generated_css(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());
        $sections = json_encode([
            ['id' => 'a', 'type' => 'html', 'bodyHtml' => [
                'ja' => '<section class="theme-default md:flex bg-accent">`code` ${name} \\</section>',
                'en' => '<section class="tracking-[0.12em] w-[17px]">English</section>',
            ]],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/top-settings', ['settings' => ['topSections' => $sections]])->assertOk();
        self::assertSame($sections, Setting::query()->where('key', 'top_sections')->value('value'));
    }

    /** group / peer マーカー単体は TOP 保存で拒否しない */
    public function test_accepts_bare_group_and_peer_marker_classes(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());
        $sections = json_encode([
            ['id' => 'a', 'type' => 'html', 'bodyHtml' => [
                'ja' => '<div class="group">ja</div>',
                'en' => '<div class="peer group/card">en</div>',
            ]],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/top-settings', ['settings' => ['topSections' => $sections]])->assertOk();
        self::assertSame($sections, Setting::query()->where('key', 'top_sections')->value('value'));
    }

    /** 検証処理が使えないときも本文と同時送信した設定を保存しない */
    public function test_keeps_existing_values_when_css_validation_is_unavailable(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());
        $before = '[{"id":"a","type":"html","bodyHtml":"<p>before</p>"}]';
        $this->app->make(SettingWriteService::class)->saveValues(['top_sections' => $before]);
        Process::fake(['*' => Process::result(errorOutput: '/private/failure', exitCode: 1)]);

        $this->putJson('/api/admin/top-settings', ['settings' => [
            'topSections' => '[{"id":"a","type":"html","bodyHtml":"<p class=\"flex\">after</p>"}]',
            'topMetaTitle' => 'changed',
        ]])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.topSections'])
            ->assertDontSee('/private/failure');

        self::assertSame($before, Setting::query()->where('key', 'top_sections')->value('value'));
        self::assertNotSame('changed', Setting::query()->where('key', 'top_meta_title')->value('value'));
    }
}
