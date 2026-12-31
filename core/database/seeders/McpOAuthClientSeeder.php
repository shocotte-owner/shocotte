<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Database\Seeder;
use Laravel\Passport\Passport;

/**
 * MCP 説明に掲載する AI クライアント用 public OAuth client を登録する
 */
class McpOAuthClientSeeder extends Seeder
{
    /**
     * public client を同じ client id で登録・更新する
     *
     * @param Repository $config アプリケーション設定
     */
    public function run(Repository $config): void
    {
        /** @var array<string, array{
         *     id: string,
         *     name: string,
         *     redirectUris: list<string>,
         *     grantTypes: list<string>
         * }> $clients
         */
        $clients = $config->get('mcp_oauth.clients', []);
        /** @var list<string> $scopes */
        $scopes = array_keys($config->get('mcp_oauth.scopes', []));

        foreach ($clients as $client) {
            Passport::client()->newQuery()->updateOrCreate(
                ['id' => $client['id']],
                [
                    'name' => $client['name'],
                    'secret' => null,
                    'provider' => null,
                    'redirect_uris' => $client['redirectUris'],
                    'grant_types' => $client['grantTypes'],
                    'scopes' => $scopes,
                    'revoked' => false,
                ],
            );
        }
    }
}
