<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理 API のバリデーション 422 が Admin locale に追従し、errors キーが camelCase であることを固定する
 *
 * 仕組み（SetAdminLocale + admin.php validation + ApiCase::toCamelKeys）に依存する。
 * 本テストは HTTP 経由での locale 連動と camelCase キーの回帰を防ぐ。
 */
class AdminValidationLocaleTest extends TestCase
{
    use RefreshDatabase;

    /** 指定 admin_locale のバックエンドユーザーで認証する
     *
     * @param  string $locale 管理画面 locale
     */
    private function actingAsAdminWithLocale(string $locale): User
    {
        $user = User::factory()->admin()->create(['admin_locale' => $locale]);
        Sanctum::actingAs($user);

        return $user;
    }

    /** admin_locale=en の記事作成バリデーションは英語メッセージを返す */
    public function test_article_validation_message_uses_english_for_en_locale(): void
    {
        $this->actingAsAdminWithLocale('en');

        $this->postJson('/api/admin/articles', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.title.0', 'The title field is required.');
    }

    /** admin_locale=ja の記事作成バリデーションは日本語メッセージを返す */
    public function test_article_validation_message_uses_japanese_for_ja_locale(): void
    {
        $this->actingAsAdminWithLocale('ja');

        $this->postJson('/api/admin/articles', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.title.0', 'タイトルは必須です。');
    }

    /** 同一入力でも locale で attributes 名を含む文言全体が切り替わる（pageType） */
    public function test_page_validation_switches_attribute_label_by_locale(): void
    {
        $this->actingAsAdminWithLocale('en');
        $this->postJson('/api/admin/pages', ['title' => 'Incomplete'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.pageType.0', 'The page type field is required.');

        $this->actingAsAdminWithLocale('ja');
        $this->postJson('/api/admin/pages', ['title' => 'Incomplete'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.pageType.0', 'ページ種別は必須です。');
    }

    /** errors キーは locale に関わらず camelCase（snake を含まない） */
    public function test_validation_error_keys_stay_camel_case_regardless_of_locale(): void
    {
        $this->actingAsAdminWithLocale('ja');

        $response = $this->postJson('/api/admin/pages', ['title' => 'Incomplete'])
            ->assertUnprocessable();

        $keys = array_keys($response->json('errors'));
        $this->assertContains('pageType', $keys);
        $this->assertNotContains('page_type', $keys);
    }

    /** ドメイン固有メッセージ（PageRequest::withValidator）も locale に追従する */
    public function test_domain_specific_message_follows_locale(): void
    {
        $formParts = [
            [
                'fieldKey' => 'code',
                'partType' => 'input_regex',
                'label' => 'Code',
                'required' => true,
                'options' => null,
                'validationRegex' => '',
            ],
        ];

        $this->actingAsAdminWithLocale('en');
        $enErrors = $this->postJson('/api/admin/pages', [
            'title' => 'Regex Form',
            'slug' => 'regex-form-en',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => $formParts,
        ])->assertUnprocessable()->json('errors');

        $this->assertSame(
            'The validationRegex field is required for regex input parts.',
            $enErrors['formParts.0.validationRegex'][0] ?? null,
        );

        $this->actingAsAdminWithLocale('ja');
        $jaErrors = $this->postJson('/api/admin/pages', [
            'title' => 'Regex Form',
            'slug' => 'regex-form-ja',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => $formParts,
        ])->assertUnprocessable()->json('errors');

        $this->assertSame(
            '正規表現パーツには validationRegex が必須です。',
            $jaErrors['formParts.0.validationRegex'][0] ?? null,
        );
    }
}
