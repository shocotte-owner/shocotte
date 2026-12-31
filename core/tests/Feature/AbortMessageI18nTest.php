<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleHeader;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * abort／HTTP 例外の運用者・会員向け文言が locale 辞書経由であること
 *
 * ハードコード日本語／英語が残ると locale 切替で文言が固定される
 */
final class AbortMessageI18nTest extends TestCase
{
    use RefreshDatabase;

    /** 管理 API の未認証 401 は admin_locale に追従する */
    public function test_backend_unauthenticated_message_follows_admin_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);

        $this->getJson('/api/admin/dashboard')
            ->assertUnauthorized()
            ->assertJsonPath('message', __('admin.errors.unauthenticated', locale: 'en'));
    }

    /** 会員ロールの管理 API 403 は admin 既定 locale=en で英語になる */
    public function test_backend_forbidden_message_uses_english_for_en_admin_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);
        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/admin/dashboard')
            ->assertForbidden()
            ->assertJsonPath('message', __('admin.errors.backend_forbidden', locale: 'en'));
    }

    /** 会員機能 OFF の 403 は訪問者 locale=en で英語になる */
    public function test_member_disabled_message_uses_english_for_en_public_locale(): void
    {
        $this->enablePublicI18n();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->withHeader(PublicLocaleHeader::Visitor->value, 'en')
            ->getJson('/api/member/profile')
            ->assertForbidden()
            ->assertJsonPath('message', __('public.errors.member_disabled', locale: 'en'));
    }

    /** 会員ログイン停止の 403 は辞書キー経由（ハードコード日本語ではない） */
    public function test_member_login_disabled_message_comes_from_public_dictionary(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_login_enabled')->update(['value' => '0']);

        $this->postJson('/api/member/login', [
            'email' => 'anyone@example.com',
            'password' => 'password',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', __('public.errors.member_login_disabled'));
    }
}
