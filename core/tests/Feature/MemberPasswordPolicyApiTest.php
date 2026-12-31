<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberPasswordSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員パスワード方針の API 契約（登録・変更・設定公開・管理保存）
 */
class MemberPasswordPolicyApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 既定方針（8 + 英字 + 数字）で弱い PW は 422 */
    public function test_register_rejects_weak_password_under_default_policy(): void
    {
        $this->postJson('/api/member/register', [
            'email' => 'weak@example.com',
            'password' => 'abcdefgh',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /** symbol ON で記号なし PW は 422 */
    public function test_register_rejects_password_without_symbol_when_required(): void
    {
        Setting::query()->where('key', MemberPasswordSettingKey::RequireSymbol->value)->update(['value' => '1']);

        $this->postJson('/api/member/register', [
            'email' => 'nosymbol@example.com',
            'password' => 'password1',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /** 3 トグル OFF + min 満たせば登録 OK（tier 1 相当） */
    public function test_register_accepts_length_only_password_when_toggles_off(): void
    {
        Setting::query()->where('key', MemberPasswordSettingKey::MinLength->value)->update(['value' => '6']);
        Setting::query()->where('key', MemberPasswordSettingKey::RequireLetter->value)->update(['value' => '0']);
        Setting::query()->where('key', MemberPasswordSettingKey::RequireNumber->value)->update(['value' => '0']);
        Setting::query()->where('key', MemberPasswordSettingKey::RequireSymbol->value)->update(['value' => '0']);

        $this->postJson('/api/member/register', [
            'email' => 'length@example.com',
            'password' => 'abcdef',
        ])->assertCreated();
    }

    /** パスワード変更も同一方針を適用 */
    public function test_password_update_rejects_weak_new_password(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);
        Sanctum::actingAs($customer);

        $this->putJson('/api/member/password', [
            'currentPassword' => 'password123',
            'password' => 'abcdefgh',
            'passwordConfirmation' => 'abcdefgh',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    /** GET /api/settings に camelCase 4 キーが含まれる */
    public function test_public_settings_exposes_member_password_policy_keys(): void
    {
        $response = $this->getJson('/api/settings')->assertOk();

        $json = $response->json();
        self::assertArrayHasKey('memberPasswordMinLength', $json);
        self::assertArrayHasKey('memberPasswordRequireLetter', $json);
        self::assertArrayHasKey('memberPasswordRequireNumber', $json);
        self::assertArrayHasKey('memberPasswordRequireSymbol', $json);
        self::assertSame('8', $json['memberPasswordMinLength']);
    }

    /** 管理設定 PUT: min=5 は 422 */
    public function test_admin_settings_rejects_invalid_min_length(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordMinLength' => '5',
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberPasswordMinLength']);
    }

    /** 管理設定 PUT: 不正フラグは 422 */
    public function test_admin_settings_rejects_invalid_flag(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordRequireSymbol' => '2',
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberPasswordRequireSymbol']);
    }
}
