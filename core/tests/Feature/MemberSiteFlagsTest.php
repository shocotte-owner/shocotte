<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員機能フラグ（MemberSiteFlags）と公開 API ゲート
 */
class MemberSiteFlagsTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 会員ログイン停止時は 403 */
    public function test_member_login_returns_403_when_login_disabled(): void
    {
        Setting::query()->where('key', 'member_login_enabled')->update(['value' => '0']);

        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertForbidden();
    }

    /** 会員機能 OFF 時は登録 API が 403 */
    public function test_member_register_returns_403_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $this->postJson('/api/member/register', [
            'email' => 'new@example.com',
            'password' => 'password123',
        ])->assertForbidden();
    }

    /** 会員機能 OFF 時は会員限定ページをログイン済みでも 404（resolve） */
    public function test_member_only_page_hidden_when_member_feature_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        Page::factory()->create([
            'slug' => 'members-only',
            'page_type' => 'normal',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/public/resolve/members-only')->assertNotFound();
    }

    /** 会員機能 OFF 時は専用 API でも会員限定記事がログイン済みで 404 */
    public function test_member_only_article_api_hidden_when_member_feature_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $article = Article::factory()->create([
            'slug' => 'vip-article',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/articles/'.$article->slug)->assertNotFound();
        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    /** 会員機能 OFF 時は専用 API でも会員限定ページがログイン済みで 404 */
    public function test_member_only_page_api_hidden_when_member_feature_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        Page::factory()->create([
            'slug' => 'vip-page',
            'page_type' => 'normal',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/pages/vip-page')->assertNotFound();
    }

    /** 会員機能 OFF 時は会員限定フォームの show/submit がログイン済みで 404 */
    public function test_member_only_form_api_hidden_when_member_feature_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $form = Page::factory()->create([
            'slug' => 'vip-form',
            'page_type' => 'form',
            'visibility' => Visibility::Member->value,
            'form_parts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => '氏名',
                    'required' => true,
                ],
            ],
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/forms/'.$form->slug)->assertNotFound();
        $this->postJson('/api/forms/'.$form->slug, ['name' => 'Ada'])->assertNotFound();
    }

    /** 会員機能 ON + ログインなら会員限定記事・ページは専用 API で 200 */
    public function test_member_only_content_visible_on_dedicated_api_when_enabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);

        $article = Article::factory()->create([
            'slug' => 'ok-vip-article',
            'visibility' => Visibility::Member->value,
        ]);
        Page::factory()->create([
            'slug' => 'ok-vip-page',
            'page_type' => 'normal',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/articles/'.$article->slug)->assertOk();
        $this->getJson('/api/pages/ok-vip-page')->assertOk();
    }

    /** 会員機能 OFF 時は認証済み会員セッション API が 403 */
    public function test_authenticated_member_apis_forbidden_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);
        Sanctum::actingAs($customer);

        $this->getJson('/api/member/profile')->assertForbidden();
        $this->putJson('/api/member/profile', [
            'email' => $customer->email,
        ])->assertForbidden();
        $this->putJson('/api/member/password', [
            'currentPassword' => 'password123',
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertForbidden();
        $this->getJson('/api/member/login-history')->assertForbidden();
        $this->postJson('/api/member/withdraw')->assertForbidden();
    }

    /** メンテナンス中は認証済み会員セッション API が 503（訪問者 locale で解決） */
    public function test_authenticated_member_apis_service_unavailable_during_maintenance(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_message')
            ->update(['value' => 'ただいまメンテナンス中です']);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/member/profile')
            ->assertStatus(503)
            ->assertJsonPath('message', 'ただいまメンテナンス中です');
    }

    /**
     * メンテナンス 503 は訪問者 locale でメッセージを返す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_maintenance_message_resolved_by_visitor_locale_on_member_api(): void
    {
        $this->enablePublicI18n();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_message')
            ->update([
                'value' => json_encode([
                    'ja' => '日本語メンテナンス',
                    'en' => 'English maintenance',
                ], JSON_THROW_ON_ERROR),
            ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->call(
            'GET',
            '/api/member/profile',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertStatus(503)
            ->assertJsonPath('message', 'English maintenance');
    }

    /** 案内文だけでは会員機能メンテナンスにならない */
    public function test_message_alone_does_not_enable_member_maintenance(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_enabled')->update(['value' => '0']);
        Setting::query()->where('key', 'member_maintenance_message')
            ->update(['value' => 'ただいまメンテナンス中です']);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/member/profile')->assertOk();
        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('0', $json['memberMaintenanceEnabled']);
        self::assertSame('ただいまメンテナンス中です', $json['memberMaintenanceMessage']);
    }

    /** スイッチ ON で案内文が空でも会員 API は既定文で 503 */
    public function test_enabled_member_maintenance_uses_default_message_when_blank(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_maintenance_message')->update(['value' => '']);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/member/profile')
            ->assertStatus(503)
            ->assertJsonPath('message', __('public.errors.member_maintenance'));
    }

    /** 会員機能メンテナンスのスイッチは 0 と 1 以外を拒否する */
    public function test_member_maintenance_flag_rejects_non_binary_value(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberMaintenanceEnabled' => 'on',
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.memberMaintenanceEnabled']);
    }

    /** ログイン停止でも会員機能 ON なら既存セッションのプロフィールは使える */
    public function test_profile_ok_when_login_disabled_but_member_enabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_login_enabled')->update(['value' => '0']);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/member/profile')->assertOk();
    }

    /** バックエンドユーザーはプロフィールAPIを利用できない */
    public function test_profile_forbidden_for_backend_user(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/member/profile')
            ->assertForbidden()
            ->assertJsonPath(
                'message',
                __('public.errors.backend_session_blocks_member'),
            );
    }

    /** 会員機能 OFF 時はパスワード再設定送信が 403 */
    public function test_password_reset_send_forbidden_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $this->postJson('/api/member/password-reset', [
            'email' => 'anyone@example.com',
        ])->assertForbidden();
    }
}
