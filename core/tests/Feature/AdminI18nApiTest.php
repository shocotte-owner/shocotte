<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Support\AdminListPerPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理 i18n API（辞書取得・locale 更新） */
final class AdminI18nApiTest extends TestCase
{
    use RefreshDatabase;

    /** GET /api/admin/i18n は locale と辞書を返す */
    public function test_show_returns_translations_for_resolved_locale(): void
    {
        $user = User::factory()->editor()->create(['admin_locale' => 'en']);
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/admin/i18n')->assertOk();

        $response->assertJsonPath('locale', 'en')
            ->assertJsonPath('translations.ui.common.save', 'Save')
            ->assertJsonPath(
                'translations.ui.settings.topSectionTypes.html',
                'HTML',
            )
            ->assertJsonPath(
                'translations.ui.settings.topPageDisplayPage',
                'Page',
            );

        $codes = collect($response->json('availableLocales'))->pluck('code')->all();
        self::assertContains('ja', $codes);
        self::assertContains('en', $codes);

        $response->assertJsonPath('listPerPage.default', AdminListPerPage::default());
        self::assertSame(AdminListPerPage::allowed(), $response->json('listPerPage.allowed'));
    }

    /** appLocale / appTimezone は APP 設定（UI locale と独立） */
    public function test_show_includes_app_locale_and_timezone(): void
    {
        config(['app.admin_default_locale' => 'ja', 'app.timezone' => 'Asia/Tokyo']);
        $user = User::factory()->editor()->create(['admin_locale' => 'en']);
        Sanctum::actingAs($user);

        $this->getJson('/api/admin/i18n')
            ->assertOk()
            ->assertJsonPath('locale', 'en')
            ->assertJsonPath('appLocale', 'ja')
            ->assertJsonPath('appTimezone', 'Asia/Tokyo');
    }

    /** PUT locale は users.admin_locale を更新する */
    public function test_update_locale_persists_user_preference(): void
    {
        $user = User::factory()->editor()->create(['admin_locale' => null]);
        Sanctum::actingAs($user);

        $this->putJson('/api/admin/i18n/locale', ['adminLocale' => 'en'])
            ->assertOk()
            ->assertJsonPath('user.adminLocale', 'en');

        self::assertSame('en', $user->fresh()?->admin_locale);
    }

    /** 利用不可 locale は normalize して保存（422 にしない） */
    public function test_update_locale_normalizes_invalid_code(): void
    {
        $user = User::factory()->editor()->create(['admin_locale' => 'en']);
        Sanctum::actingAs($user);

        $this->putJson('/api/admin/i18n/locale', ['adminLocale' => 'xx'])
            ->assertOk()
            ->assertJsonPath('user.adminLocale', 'ja');

        self::assertSame('ja', $user->fresh()?->admin_locale);
    }

    /** ゲストは APP_LOCALE の辞書を取得できる */
    public function test_show_allows_guest_with_default_locale(): void
    {
        config(['app.admin_default_locale' => 'en', 'app.timezone' => 'UTC']);

        $response = $this->getJson('/api/admin/i18n')->assertOk();

        $response->assertJsonPath('locale', 'en')
            ->assertJsonPath('appLocale', 'en')
            ->assertJsonPath('appTimezone', 'UTC')
            ->assertJsonPath('translations.ui.common.save', 'Save');
    }

    /** PUT locale はゲスト 401 */
    public function test_update_locale_requires_auth(): void
    {
        $this->putJson('/api/admin/i18n/locale', ['adminLocale' => 'en'])
            ->assertUnauthorized();
    }

    /** 管理 Web の interpolateTranslation は {key} 形式（Laravel の :key ではない） */
    public function test_theme_import_selected_count_uses_brace_placeholder(): void
    {
        $user = User::factory()->editor()->create(['admin_locale' => 'ja']);
        Sanctum::actingAs($user);

        $this->getJson('/api/admin/i18n')
            ->assertOk()
            ->assertJsonPath(
                'translations.ui.settings.themeImport.selectedCount',
                '{count} 件選択中',
            )
            ->assertJsonPath(
                'translations.ui.settings.themeImport.excludedCount',
                '{count} 件は取り込み対象外のため除外しました',
            );
    }

    /** ユーザー nav は管理ユーザー/会員。rbac と「権限」を重ねない */
    public function test_users_nav_labels_are_staff_and_members_not_permissions(): void
    {
        $user = User::factory()->admin()->create(['admin_locale' => 'ja']);
        Sanctum::actingAs($user);

        $ja = $this->getJson('/api/admin/i18n')->assertOk();
        $ja->assertJsonPath('translations.ui.nav.users', '管理ユーザー / 会員')
            ->assertJsonPath('translations.ui.pageMeta.users.title', '管理ユーザー / 会員')
            ->assertJsonPath(
                'translations.ui.pageMeta.users.description',
                '管理ユーザーと会員の一覧・作成・編集',
            );

        $usersNavJa = $ja->json('translations.ui.nav.users');
        self::assertIsString($usersNavJa);
        self::assertStringNotContainsString('権限', $usersNavJa);

        $user->forceFill(['admin_locale' => 'en'])->save();
        $en = $this->getJson('/api/admin/i18n')->assertOk();
        $en->assertJsonPath('translations.ui.nav.users', 'Staff users / Members')
            ->assertJsonPath('translations.ui.pageMeta.users.title', 'Staff users / Members')
            ->assertJsonPath(
                'translations.ui.pageMeta.users.description',
                'List, create, and edit staff users and members',
            );

        $usersNavEn = $en->json('translations.ui.nav.users');
        self::assertIsString($usersNavEn);
        self::assertStringNotContainsString('Permissions', $usersNavEn);
    }
}
