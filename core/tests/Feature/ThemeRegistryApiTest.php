<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 登録済みテーマ一覧 API */
final class ThemeRegistryApiTest extends TestCase
{
    use RefreshDatabase;

    /** 各テスト前に反映状態を掃除する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->resetThemeReflectStorage();
    }

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    /** 未認証は 401 */
    public function test_registered_themes_requires_authentication(): void
    {
        $this->getJson('/api/admin/settings/registered-themes')->assertUnauthorized();
    }

    /** 編集者は 403 */
    public function test_registered_themes_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/settings/registered-themes')->assertForbidden();
    }

    /** web パス未設定時は 422 */
    public function test_registered_themes_rejects_when_web_path_missing(): void
    {
        config(['shocotte.theme.web_path' => '/path/does/not/exist-shocotte']);

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/settings/registered-themes')->assertUnprocessable();
    }

    /** 管理者は camelCase で一覧を取得できる */
    public function test_admin_can_list_registered_themes(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'custom-api-theme', 'Custom API', 'from test');

        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/settings/registered-themes')
            ->assertOk()
            ->assertJsonPath('themes.0.slug', 'custom-api-theme')
            ->assertJsonPath('themes.0.name', 'Custom API')
            ->assertJsonPath('themes.0.origin', 'custom')
            ->assertJsonPath('themes.0.previewTopUrl', null)
            ->assertJsonPath('themes.1.slug', 'default')
            ->assertJsonPath('themes.1.origin', 'builtin')
            ->assertJsonPath('themes.1.previewTopUrl', null);

        LocalDirectory::removeRecursively($webPath);
    }

    /** キャプチャがあるテーマは previewTopUrl と画像取得ができる */
    public function test_admin_can_fetch_theme_preview_top_when_present(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $png = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
            true,
        );
        $this->assertNotFalse($png);
        file_put_contents(
            $themesDir.DIRECTORY_SEPARATOR.'default'.DIRECTORY_SEPARATOR.'preview-top.png',
            $png,
        );
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/settings/registered-themes')
            ->assertOk()
            ->assertJsonPath(
                'themes.0.previewTopUrl',
                '/api/admin/settings/registered-themes/default/preview-top',
            );

        $this->get('/api/admin/settings/registered-themes/default/preview-top')
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');

        LocalDirectory::removeRecursively($webPath);
    }

    /** キャプチャが無いテーマの preview-top は 404 */
    public function test_theme_preview_top_not_found_without_file(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->get('/api/admin/settings/registered-themes/default/preview-top')
            ->assertNotFound();

        LocalDirectory::removeRecursively($webPath);
    }

    /** 未認証の preview-top は 401 */
    public function test_theme_preview_top_requires_authentication(): void
    {
        $this->getJson('/api/admin/settings/registered-themes/default/preview-top')
            ->assertUnauthorized();
    }

    /** 空一覧にはならない（default を含む） */
    public function test_registered_themes_is_not_empty_when_default_exists(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/settings/registered-themes');
        $response->assertOk();
        $this->assertNotEmpty($response->json('themes'));

        LocalDirectory::removeRecursively($webPath);
    }

    /** 未認証の削除は 401 */
    public function test_delete_registered_theme_requires_authentication(): void
    {
        $this->deleteJson('/api/admin/settings/registered-themes/corp')->assertUnauthorized();
    }

    /** 編集者は削除 403 */
    public function test_delete_registered_theme_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->deleteJson('/api/admin/settings/registered-themes/corp')->assertForbidden();
    }

    /** default は削除できない */
    public function test_delete_registered_theme_rejects_default(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/default')
            ->assertUnprocessable();

        $this->assertTrue(is_dir($themesDir.DIRECTORY_SEPARATOR.'default'));

        LocalDirectory::removeRecursively($webPath);
    }

    /** 存在しない slug は 404 */
    public function test_delete_registered_theme_not_found(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/missing-theme')
            ->assertNotFound();

        LocalDirectory::removeRecursively($webPath);
    }

    /** カスタムテーマを物理削除し一覧から消える */
    public function test_admin_can_delete_registered_theme(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'deletable-theme', 'Deletable', 'to remove');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
            'shocotte.theme.reflect_sync' => true,
            'shocotte.theme.build_command' => 'true',
            'shocotte.theme.restart_command' => '',
        ]);

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/deletable-theme')
            ->assertOk()
            ->assertJsonPath('activeThemeReset', false)
            ->assertJsonPath('reflectRequested', true);

        $this->assertFalse(is_dir($themesDir.DIRECTORY_SEPARATOR.'deletable-theme'));

        $this->getJson('/api/admin/settings/registered-themes')
            ->assertOk()
            ->assertJsonCount(1, 'themes')
            ->assertJsonPath('themes.0.slug', 'default');

        LocalDirectory::removeRecursively($webPath);
    }

    /** active_theme が削除対象なら default に戻す */
    public function test_delete_registered_theme_resets_active_theme(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'active-delete', 'Active Delete', 'active');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'active-delete', 'public_visible' => true],
        );

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/active-delete')
            ->assertOk()
            ->assertJsonPath('activeThemeReset', true);

        $this->assertSame(
            'default',
            Setting::query()->where('key', 'active_theme')->value('value'),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * active 削除は default アーカイブを戻し、削除テーマのアーカイブ行は残さない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_delete_active_theme_restores_default_top_and_forgets_archive(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'active-delete', 'Active Delete', 'active');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'active-delete', 'public_visible' => true],
        );
        $live = json_encode([
            ['id' => 'active-html', 'type' => 'html', 'bodyHtml' => '<p>削除するライブ</p>'],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $defaultHtml = json_encode([
            ['id' => 'default-html', 'type' => 'html', 'bodyHtml' => '<p>default退避</p>'],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        (new SettingWriteService)->saveValues([
            TopSectionsSettingKey::Sections->value => $live,
        ]);
        $archive = $this->app->make(ThemeTopLayoutArchiveService::class);
        $archive->put('active-delete', json_encode([
            ['id' => 'gone', 'type' => 'html', 'bodyHtml' => '<p>消える</p>'],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
        $archive->put('default', $defaultHtml);

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/active-delete')
            ->assertOk()
            ->assertJsonPath('activeThemeReset', true);

        self::assertNull($archive->find('active-delete'));
        self::assertSame($defaultHtml, $this->getJson('/api/settings')->assertOk()->json('topSections'));
        self::assertStringNotContainsString(
            '削除するライブ',
            (string) $this->getJson('/api/settings')->assertOk()->json('topSections'),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** 削除後の反映は消したテーマフォルダを作り直さない */
    public function test_delete_active_theme_reflect_does_not_recreate_folder(): void
    {
        $webPath = $this->makeTemporaryWebTree();
        $themesDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes';
        $this->writeMinimalTheme($themesDir, 'default', 'Default', 'fallback');
        $this->writeMinimalTheme($themesDir, 'corp', 'Corp', 'corp');
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_registry_command' => 'true',
            'shocotte.theme.reflect_sync' => true,
            'shocotte.theme.build_command' => 'true',
            'shocotte.theme.restart_command' => '',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'corp', 'public_visible' => true],
        );

        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/corp')
            ->assertOk()
            ->assertJsonPath('activeThemeReset', true);

        $this->assertFalse(is_dir($themesDir.DIRECTORY_SEPARATOR.'corp'));
        $this->assertSame(
            'default',
            Setting::query()->where('key', 'active_theme')->value('value'),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** _shared は削除できない（slug 検証） */
    public function test_delete_registered_theme_rejects_reserved_slug(): void
    {
        Sanctum::actingAs($this->admin());

        $this->deleteJson('/api/admin/settings/registered-themes/_shared')
            ->assertNotFound();
    }

    /** 一時 web ツリーを作る */
    private function makeTemporaryWebTree(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-registry-api-'.uniqid('', true);
        mkdir($path);

        return $path;
    }

    /**
     * 最小テーマディレクトリを書き込む
     *
     * @param  string $themesDir   Themes ルート
     * @param  string $slug        識別子
     * @param  string $name        表示名
     * @param  string $description 説明
     */
    private function writeMinimalTheme(
        string $themesDir,
        string $slug,
        string $name,
        string $description,
    ): void {
        $themeDir = $themesDir.DIRECTORY_SEPARATOR.$slug;
        mkdir($themeDir, 0777, true);
        file_put_contents(
            $themeDir.DIRECTORY_SEPARATOR.'theme.meta.ts',
            sprintf(
                "export const meta = { name: '%s', description: '%s', version: '1.0.0' };",
                $name,
                $description,
            ),
        );
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'index.ts', 'export {}');
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'layout.tsx', 'export {}');
        file_put_contents($themeDir.DIRECTORY_SEPARATOR.'tokens.css', '/* tokens */');
    }
}
