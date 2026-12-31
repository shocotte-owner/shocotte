<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * 会員ログイン POST /api/member/login の試行回数制限
 */
final class MemberLoginRateLimitTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_login_enabled')->update(['value' => '1']);
        $this->disableMemberEmailVerification();
        config([
            'shocotte.member_login.attempts_per_identifier' => 5,
            'shocotte.member_login.attempts_per_identifier_decay_seconds' => 60,
            'shocotte.member_login.attempts_per_ip' => 30,
            'shocotte.member_login.attempts_per_ip_decay_seconds' => 60,
        ]);
        User::factory()->create([
            'email' => 'limit@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);
    }

    /** 上限を超えると、正しいパスワードでも 429 になり、ログインしない */
    public function test_blocks_after_limit_even_with_correct_password(): void
    {
        $this->freezeTime();
        for ($i = 0; $i < 5; $i++) {
            $this->login('limit@example.com', 'wrong-password')->assertStatus(422);
        }

        $this->login('limit@example.com', 'password123')
            ->assertStatus(429)
            ->assertJsonPath('message', __('public.errors.too_many_login_attempts', ['seconds' => 60]))
            ->assertJsonStructure(['errors' => ['email']]);
        $this->assertGuest('web');
    }

    /** 上限内なら正しいパスワードでログインできる */
    public function test_allows_login_within_limit(): void
    {
        for ($i = 0; $i < 4; $i++) {
            $this->login('limit@example.com', 'wrong-password')->assertStatus(422);
        }

        $this->login('limit@example.com', 'password123')->assertOk();
        $this->assertAuthenticated('web');
    }

    /** 秒数が過ぎれば再びログインできる */
    public function test_allows_login_after_decay(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->login('limit@example.com', 'wrong-password');
        }
        $this->login('limit@example.com', 'password123')->assertStatus(429);

        $this->travel(61)->seconds();

        $this->login('limit@example.com', 'password123')->assertOk();
    }

    /** メールアドレスの大文字小文字と前後の空白は同じ識別値として数える */
    public function test_counts_email_case_insensitively(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->login('LIMIT@Example.com', 'wrong-password');
        }

        $this->login('limit@example.com', 'password123')->assertStatus(429);
    }

    /** 別のメールアドレス・別の IP は、識別値の上限に巻き込まれない */
    public function test_identifier_limit_is_scoped_to_email_and_ip(): void
    {
        User::factory()->create([
            'email' => 'other@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);
        for ($i = 0; $i < 5; $i++) {
            $this->login('limit@example.com', 'wrong-password');
        }

        $this->login('other@example.com', 'password123')->assertOk();
        $this->postJson('/api/auth/logout')->assertSuccessful();

        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])
            ->postJson('/api/member/login', ['email' => 'limit@example.com', 'password' => 'password123'])
            ->assertOk();
    }

    /** 同じ IP からの試行は、メールアドレスを変えても IP の上限で止まる */
    public function test_ip_limit_applies_across_emails(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->login("guess{$i}@example.com", 'wrong-password')->assertStatus(422);
        }

        $this->login('limit@example.com', 'password123')->assertStatus(429);
        $this->assertGuest('web');
    }

    /**
     * @param  string $email    メールアドレス
     * @param  string $password パスワード
     */
    private function login(string $email, string $password): TestResponse
    {
        return $this->postJson('/api/member/login', ['email' => $email, 'password' => $password]);
    }
}
