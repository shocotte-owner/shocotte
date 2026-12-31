<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\McpOAuth\Services\McpOAuthConfiguration;
use App\Domain\McpOAuth\Services\McpOAuthResourceCatalog;
use App\Models\OAuthUser;
use App\Models\User;
use DateInterval;
use Laravel\Passport\Contracts\OAuthenticatable;
use Laravel\Passport\Passport;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Sanctum と Passport の利用者モデル分離
 */
final class McpOAuthUserProviderTest extends TestCase
{
    /** Passport provider だけが OAuth トークンを保持する */
    #[Test]
    public function oauth_provider_uses_dedicated_model_on_users_table(): void
    {
        $oauthUser = new OAuthUser;

        $this->assertSame('users', $oauthUser->getTable());
        $this->assertInstanceOf(OAuthenticatable::class, $oauthUser);
        $this->assertNotInstanceOf(User::class, $oauthUser);
        $this->assertNotInstanceOf(OAuthenticatable::class, new User);
        $this->assertSame(OAuthUser::class, config('auth.providers.oauth_users.model'));
        $this->assertSame('passport', config('auth.guards.api.driver'));
        $this->assertSame('oauth_users', config('auth.guards.api.provider'));
    }

    /** テーマとコンテンツは別 resource と別 scope 集合を持つ */
    #[Test]
    public function oauth_resources_and_scopes_are_registered_separately(): void
    {
        $configuration = app(McpOAuthConfiguration::class);
        $resources = $configuration->resources();

        $this->assertSame(
            (string) config('shocotte.front_url').'/mcp/theme',
            $resources['theme']['resource'],
        );
        $this->assertSame(['mcp:theme:read'], $resources['theme']['scopes']);
        $this->assertSame(
            [
                'mcp:content:read',
                'mcp:content:write',
                'mcp:content:publish',
            ],
            $resources['content']['scopes'],
        );
        $this->assertNotContains('mcp:theme:read', $resources['content']['scopes']);
        $this->assertSame(array_keys($configuration->scopes()), Passport::scopeIds());

        $catalog = app(McpOAuthResourceCatalog::class);
        $this->assertSame(
            $resources['theme']['resource'],
            $catalog->resourceForScopes(['mcp:theme:read']),
        );
        $this->assertNull($catalog->resourceForScopes([
            'mcp:theme:read',
            'mcp:content:read',
        ]));
        $this->assertFalse($catalog->allows($resources['theme']['resource'], []));
        $this->assertSame('PT10M', $this->intervalSpec(Passport::tokensExpireIn()));
        $this->assertSame('P30D', $this->intervalSpec(Passport::refreshTokensExpireIn()));
    }

    /**
     * DateInterval を契約比較用文字列へ変換
     *
     * @param DateInterval $interval 有効期間
     */
    private function intervalSpec(DateInterval $interval): string
    {
        if ($interval->d > 0) {
            return 'P'.$interval->d.'D';
        }

        return 'PT'.$interval->i.'M';
    }
}
