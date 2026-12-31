<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\McpOAuth\Services\McpOAuthGrantService;
use App\Enums\RoleSlug;
use App\Models\OAuthGrant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Passport\Passport;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * 管理画面ログアウトは MCP の grant を失効する
 */
final class McpAdminLogoutTest extends TestCase
{
    use RefreshDatabase;

    /** バックエンド利用者のログアウトで、その人の grant と access token を失効する */
    public function test_admin_logout_revokes_only_that_users_mcp_grants(): void
    {
        $admin = User::factory()->admin()->create();
        $other = User::factory()->admin()->create();
        $grant = $this->grantFor($admin);
        $otherGrant = $this->grantFor($other);
        $tokenId = str_repeat('b', 40);
        $this->accessToken($admin, $grant, $tokenId);

        $this->actingAs($admin)->postJson('/api/auth/logout')->assertOk();

        $this->assertTrue($grant->fresh()->revoked);
        $this->assertTrue(Passport::token()->newQuery()->findOrFail($tokenId)->revoked);
        $this->assertFalse($otherGrant->fresh()->revoked);
    }

    /** 会員ログアウトでは MCP の grant を失効しない */
    public function test_member_logout_keeps_mcp_grants(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]);
        $grant = $this->grantFor($customer);

        $this->actingAs($customer)->postJson('/api/auth/logout')->assertOk();

        $this->assertFalse($grant->fresh()->revoked);
    }

    /**
     * @param User $user 所有者
     */
    private function grantFor(User $user): OAuthGrant
    {
        return $this->app->make(McpOAuthGrantService::class)->create(
            (string) $user->id,
            (string) config('mcp_oauth.cursorClient.id'),
            PublicSiteUrl::mcpTheme(),
            ['mcp:theme:read'],
        );
    }

    /**
     * @param User       $user    所有者
     * @param OAuthGrant $grant   Grant
     * @param string     $tokenId Access token 識別子
     */
    private function accessToken(User $user, OAuthGrant $grant, string $tokenId): void
    {
        Passport::token()->forceFill([
            'id' => $tokenId,
            'user_id' => $user->id,
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'grant_id' => $grant->id,
            'scopes' => ['mcp:theme:read'],
            'resource' => PublicSiteUrl::mcpTheme(),
            'revoked' => false,
            'expires_at' => now()->addMinutes(10),
        ])->save();
    }
}
