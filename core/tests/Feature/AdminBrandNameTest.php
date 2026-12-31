<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Services\AdminBrandNameService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 管理画面に表示する製品名（GET /api/admin/i18n の辞書）
 */
final class AdminBrandNameTest extends TestCase
{
    use RefreshDatabase;

    /** 未設定ならログイン画面とメニュー上部は Shocotte CMS */
    public function test_default_brand_name_when_unset(): void
    {
        config(['shocotte.admin_brand_name' => null]);

        $this->getJson('/api/admin/i18n', ['Accept-Language' => 'ja'])
            ->assertOk()
            ->assertJsonPath('translations.ui.auth.loginDescription', 'Shocotte CMS 管理画面')
            ->assertJsonPath('translations.ui.shell.title', 'Shocotte CMS')
            ->assertJsonPath('translations.ui.pageMeta.fallback.description', 'Shocotte CMS 管理画面');
    }

    /** 空白だけの値は未設定と同じ扱い */
    public function test_blank_value_falls_back_to_default(): void
    {
        config(['shocotte.admin_brand_name' => '   ']);

        $this->getJson('/api/admin/i18n')
            ->assertOk()
            ->assertJsonPath('translations.ui.shell.title', AdminBrandNameService::DEFAULT_NAME);
    }

    /** 設定値で丸ごと置き換え、{brand} を辞書に残さない */
    public function test_configured_brand_name_replaces_whole_product_name(): void
    {
        config(['shocotte.admin_brand_name' => 'Example CMS']);

        $response = $this->getJson('/api/admin/i18n')->assertOk();

        $response->assertJsonPath('translations.ui.shell.title', 'Example CMS');
        $description = (string) $response->json('translations.ui.auth.loginDescription');
        self::assertStringStartsWith('Example CMS ', $description);
        self::assertStringNotContainsString('Shocotte', $description);
        self::assertStringNotContainsString('{brand}', (string) json_encode($response->json('translations')));
    }

    /** 値は文字列のまま渡し、辞書の他の文言は変えない */
    public function test_configured_value_is_passed_as_plain_text(): void
    {
        config(['shocotte.admin_brand_name' => '<b>Example</b>']);

        $this->getJson('/api/admin/i18n')
            ->assertOk()
            ->assertJsonPath('translations.ui.shell.title', '<b>Example</b>')
            ->assertJsonPath('translations.ui.auth.loginTitle', __('admin.ui.auth.loginTitle'));
    }
}
