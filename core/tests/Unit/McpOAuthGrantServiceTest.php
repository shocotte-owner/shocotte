<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\McpOAuth\Exceptions\RefreshTokenReuseException;
use App\Domain\McpOAuth\Services\McpOAuthGrantService;
use App\Models\OAuthGrant;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\Grammars\SQLiteGrammar;
use Illuminate\Foundation\Testing\RefreshDatabase;
use League\OAuth2\Server\Exception\OAuthServerException;
use League\OAuth2\Server\ResponseTypes\BearerTokenResponse;
use League\OAuth2\Server\ResponseTypes\ResponseTypeInterface;
use Mockery;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/** Grant 更新の排他とトランザクション境界 */
final class McpOAuthGrantServiceTest extends TestCase
{
    use RefreshDatabase;

    /** Grant の更新ロックを取得してから発行処理を実行する */
    public function test_rotation_locks_grant_inside_transaction_before_issuing(): void
    {
        $service = $this->app->make(McpOAuthGrantService::class);
        $grant = $this->createGrant();
        $connection = $grant->getConnection();
        $initialLevel = $connection->transactionLevel();
        $grammar = $connection->getQueryGrammar();
        $locked = false;
        $probe = Mockery::mock(SQLiteGrammar::class, [$connection])->makePartial();
        $probe->shouldReceive('compileSelect')->andReturnUsing(
            function (Builder $query) use ($grammar, $connection, $initialLevel, &$locked): string {
                if ($query->from === 'oauth_grants') {
                    $this->assertTrue($query->lock);
                    $this->assertSame($initialLevel + 1, $connection->transactionLevel());
                    $locked = true;
                }

                return $grammar->compileSelect($query);
            },
        );
        $connection->setQueryGrammar($probe);
        $response = new BearerTokenResponse;

        try {
            $actual = $service->rotate($grant->id, function (OAuthGrant $current) use (&$locked, $grant, $response): ResponseTypeInterface {
                $this->assertTrue($locked);
                $this->assertSame($grant->id, $current->id);

                return $response;
            });
            $this->assertSame($response, $actual);
            $this->assertSame($initialLevel, $connection->transactionLevel());
        } finally {
            $connection->setQueryGrammar($grammar);
        }
    }

    /** 再利用による失効は OAuth エラーを返しても取り消さない */
    public function test_reuse_commits_revocation_only_for_the_affected_grant(): void
    {
        $service = $this->app->make(McpOAuthGrantService::class);
        $grant = $this->createGrant();
        $other = $this->createGrant();

        try {
            $service->rotate($grant->id, static function (OAuthGrant $current): ResponseTypeInterface {
                throw RefreshTokenReuseException::invalidRefreshToken('Token has been revoked');
            });
            $this->fail('Reused refresh token was accepted');
        } catch (RefreshTokenReuseException $exception) {
            $this->assertSame('invalid_grant', $exception->getErrorType());
            $this->assertSame(400, $exception->getHttpStatusCode());
        }

        $this->assertTrue($grant->fresh()->revoked);
        $this->assertFalse($other->fresh()->revoked);
    }

    /** 通常の発行失敗はトランザクション内の変更を取り消す */
    public function test_issuance_failure_rolls_back_changes(): void
    {
        $service = $this->app->make(McpOAuthGrantService::class);
        $grant = $this->createGrant();

        try {
            $service->rotate($grant->id, static function (OAuthGrant $current): ResponseTypeInterface {
                $current->forceFill(['revoked' => true])->save();
                throw new RuntimeException('Issuance failed');
            });
            $this->fail('Issuance failure was ignored');
        } catch (RuntimeException $exception) {
            $this->assertSame('Issuance failed', $exception->getMessage());
        }

        $this->assertFalse($grant->fresh()->revoked);
    }

    /** 再利用以外の OAuth エラーでは途中の変更を確定しない */
    public function test_other_oauth_errors_roll_back_changes(): void
    {
        $grant = $this->createGrant();

        try {
            $this->app->make(McpOAuthGrantService::class)->rotate(
                $grant->id,
                static function (OAuthGrant $current): ResponseTypeInterface {
                    $current->forceFill(['revoked' => true])->save();
                    throw OAuthServerException::invalidScope('mcp:content:write');
                },
            );
            $this->fail('Invalid scope was accepted');
        } catch (OAuthServerException $exception) {
            $this->assertSame('invalid_scope', $exception->getErrorType());
        }

        $this->assertFalse($grant->fresh()->revoked);
    }

    /**
     * ロック取得後に利用不可の grant から token を発行しない
     *
     * @param string $state 利用不可の状態
     */
    #[DataProvider('unusableGrants')]
    public function test_unusable_grant_never_calls_issuer(string $state): void
    {
        $grant = $this->createGrant();
        match ($state) {
            'revoked' => $grant->forceFill(['revoked' => true])->save(),
            'expired' => $grant->forceFill(['expires_at' => now()->subMinute()])->save(),
            'idle' => $grant->forceFill(['last_used_at' => now()->subMinutes(61)])->save(),
            'missing' => $grant->delete(),
        };

        $this->expectException(OAuthServerException::class);
        $this->app->make(McpOAuthGrantService::class)->rotate(
            $grant->id,
            function (OAuthGrant $current): ResponseTypeInterface {
                $this->fail('An unusable grant reached token issuance');
            },
        );
    }

    /**
     * 利用不可の状態を列挙する
     *
     * @return array<string, array{string}>
     */
    public static function unusableGrants(): array
    {
        return [
            'revoked' => ['revoked'],
            'expired' => ['expired'],
            'idle' => ['idle'],
            'missing' => ['missing'],
        ];
    }

    /** 検証用の独立した grant を作成する */
    private function createGrant(): OAuthGrant
    {
        return $this->app->make(McpOAuthGrantService::class)->create(
            '1',
            (string) config('mcp_oauth.cursorClient.id'),
            PublicSiteUrl::mcpTheme(),
            ['mcp:theme:read'],
        );
    }
}
