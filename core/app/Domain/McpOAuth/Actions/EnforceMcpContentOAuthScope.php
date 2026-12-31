<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Services\McpContentOAuthScopeGuard;
use App\Enums\ContentStatus;
use Illuminate\Http\Request;

/**
 * MCP OAuth 経由の Admin content API に scope を強制する入口
 *
 * Sanctum 管理画面は Guard 側でスキップする
 */
readonly class EnforceMcpContentOAuthScope
{
    /**
     * @param McpContentOAuthScopeGuard $guard Scope 強制
     */
    public function __construct(
        private McpContentOAuthScopeGuard $guard,
    ) {}

    /**
     * 読み取りに mcp:content:read を要求する
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertRead(Request $request): void
    {
        $this->guard->assertRead($request);
    }

    /**
     * MCP OAuth からの削除を拒否する
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertNotMcpOAuth(Request $request): void
    {
        $this->guard->assertNotMcpOAuth($request);
    }

    /**
     * 作成時の status に応じて write／publish を要求する
     *
     * @param Request       $request HTTP リクエスト
     * @param ContentStatus $status  作成する status
     */
    public function assertCreate(Request $request, ContentStatus $status): void
    {
        $this->guard->assertCreate($request, $status);
    }

    /**
     * 更新時（公開中の変更・published 化は publish、それ以外は write）
     *
     * @param Request       $request  HTTP リクエスト
     * @param ContentStatus $current  既存 status
     * @param ContentStatus $incoming 入力 status
     */
    public function assertUpdate(
        Request $request,
        ContentStatus $current,
        ContentStatus $incoming,
    ): void {
        $this->guard->assertUpdate($request, $current, $incoming);
    }

    /**
     * status 専用更新は publish を要求する
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertStatusChange(Request $request): void
    {
        $this->guard->assertStatusChange($request);
    }
}
