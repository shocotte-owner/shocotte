<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理 API の 401/403 メッセージが Admin locale に追従することを固定する
 */
class AdminAbilityMessageTest extends TestCase
{
    use RefreshDatabase;

    /** 指定 admin_locale の editor で認証する（users.manage なし → 403）
     *
     * @param  string $locale 管理画面 locale
     */
    private function actingAsEditorWithLocale(string $locale): User
    {
        $user = User::factory()->editor()->create(['admin_locale' => $locale]);
        Sanctum::actingAs($user);

        return $user;
    }

    /** admin_locale=en の 403 は英語メッセージ */
    public function test_forbidden_message_uses_english_for_en_locale(): void
    {
        $this->actingAsEditorWithLocale('en');

        $this->getJson('/api/admin/users/backend')
            ->assertForbidden()
            ->assertJsonPath(
                'message',
                'You do not have permission to perform this action.',
            );
    }

    /** admin_locale=ja の 403 は日本語メッセージ */
    public function test_forbidden_message_uses_japanese_for_ja_locale(): void
    {
        $this->actingAsEditorWithLocale('ja');

        $this->getJson('/api/admin/users/backend')
            ->assertForbidden()
            ->assertJsonPath('message', 'この操作を行う権限がありません');
    }
}
