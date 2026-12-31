<?php

declare(strict_types=1);

$coreOrigin = rtrim((string) env('APP_URL', 'http://127.0.0.1:8000'), '/');
$frontOrigin = rtrim((string) env('SHOCOTTE_FRONT_URL', 'http://127.0.0.1:3000'), '/');
$grantTypes = ['authorization_code', 'refresh_token'];
$clients = [
    'cursor' => [
        'id' => '01996ab8-8e2f-7e30-9c48-6f67f0b603c1',
        'name' => 'Cursor',
        'redirectUris' => [
            'http://localhost:8787/callback',
            'https://www.cursor.com/agents/mcp/oauth/callback',
        ],
        'grantTypes' => $grantTypes,
    ],
    'claudeCode' => [
        'id' => '1cfd97c7-0dab-41b0-a8f3-7519a1e1257f',
        'name' => 'Claude Code',
        'redirectUris' => [
            'http://localhost:8787/callback',
        ],
        'grantTypes' => $grantTypes,
    ],
    'codex' => [
        'id' => 'cad52ec0-8098-456a-a6dd-cba75a5a22fc',
        'name' => 'Codex',
        // Codex は http://127.0.0.1/callback を登録し、実行時にポートを入れる（RFC 8252 §7.3）
        'redirectUris' => [
            'http://127.0.0.1/callback',
        ],
        'grantTypes' => $grantTypes,
    ],
    'vsCode' => [
        'id' => '862d6048-0bee-4c92-a56e-bf177b07225b',
        'name' => 'VS Code',
        // 実接続では末尾スラッシュ付きで来る（http://127.0.0.1:33418/）
        'redirectUris' => [
            'http://127.0.0.1:33418/',
            'https://vscode.dev/redirect',
        ],
        'grantTypes' => $grantTypes,
    ],
];

return [
    'issuer' => $coreOrigin,
    'authorizationEndpoint' => $frontOrigin.'/oauth/authorize',
    'tokenEndpoint' => $coreOrigin.'/oauth/token',
    'revocationEndpoint' => $coreOrigin.'/oauth/revoke',
    'authorizationCodeMinutes' => 10,
    'accessTokenMinutes' => 10,
    'refreshTokenDays' => 30,
    /*
     * 無操作で grant を切る分数
     * 販売サイトデモの無操作 15 分・ログインから 2 時間、および管理セッション寿命とは別
     */
    'idleTimeoutMinutes' => max(1, (int) env('SHOCOTTE_MCP_IDLE_TIMEOUT_MINUTES', 60)),
    'scopes' => [
        'mcp:theme:read' => 'テーマ作成に必要な契約情報を読み取る',
        'mcp:content:read' => '記事と固定ページを読み取る',
        'mcp:content:write' => '記事と固定ページを作成・更新する',
        'mcp:content:publish' => '公開中コンテンツを変更し、公開状態へ更新する',
    ],
    'resources' => [
        'theme' => [
            'resource' => $frontOrigin.'/mcp/theme',
            'scopes' => ['mcp:theme:read'],
        ],
        'content' => [
            'resource' => $frontOrigin.'/mcp/content',
            'scopes' => [
                'mcp:content:read',
                'mcp:content:write',
                'mcp:content:publish',
            ],
        ],
    ],
    /*
     * 匿名 Dynamic Client Registration は実装しない
     * 掲載する AI クライアントごとに public client を事前登録する
     */
    'clients' => $clients,
    'cursorClient' => $clients['cursor'],
    /*
     * POST /oauth/resource-token/validate の回数制限
     * Bearer ありは access token ごと（Web 経由の複数利用者が IP 枠を共有しない）
     * Bearer 無しは送信元 IP ごと（匿名の直叩き用）
     */
    'resourceTokenValidate' => [
        'perTokenPerMinute' => 120,
        'perIpWithoutTokenPerMinute' => 60,
    ],
    /*
     * POST /oauth/mcp-rate/consume（MCP HTTP 入口・Tool）
     * 識別子あり（grant／token）は resourceTokenValidate.perTokenPerMinute と同じ
     * Bearer 無しは perIpWithoutTokenPerMinute と同じ
     */
    'mcpHttpRate' => [
        'perIdentityPerMinute' => 120,
        'perIpWithoutTokenPerMinute' => 60,
    ],
];
