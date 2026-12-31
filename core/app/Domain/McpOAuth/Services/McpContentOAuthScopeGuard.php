<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Enums\McpContentScope;
use App\Enums\ContentStatus;
use Illuminate\Http\Request;

/**
 * MCP OAuth 経由の Admin content API に scope を強制する
 *
 * Sanctum の管理画面セッションでは何もしない
 * サイト設定の公開許可は OAuth publish scope より優先する
 */
readonly class McpContentOAuthScopeGuard
{
    public const string ATTR_ACTIVE = 'mcp_oauth.active';

    public const string ATTR_SCOPES = 'mcp_oauth.scopes';

    /**
     * @param ContentMcpPublishPolicy $publish サイト側の公開許可
     */
    public function __construct(
        private ContentMcpPublishPolicy $publish,
    ) {}

    /**
     * MCP OAuth 認証中か
     *
     * @param Request $request HTTP リクエスト
     */
    public function isActive(Request $request): bool
    {
        return $request->attributes->get(self::ATTR_ACTIVE) === true;
    }

    /**
     * 読み取り（GET）に mcp:content:read を要求する
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertRead(Request $request): void
    {
        $this->assertHasScope($request, McpContentScope::Read);
    }

    /**
     * MCP OAuth からの削除を拒否する（管理画面のみ）
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertNotMcpOAuth(Request $request): void
    {
        if ($this->isActive($request)) {
            abort(403, __('admin.errors.forbidden'));
        }
    }

    /**
     * 作成時の status に応じて write／publish を要求する
     *
     * @param Request       $request HTTP リクエスト
     * @param ContentStatus $status  作成する status
     */
    public function assertCreate(Request $request, ContentStatus $status): void
    {
        if (! $this->isActive($request)) {
            return;
        }

        if ($status === ContentStatus::Published) {
            $this->assertPublishAllowed($request);

            return;
        }

        $this->assertHasScope($request, McpContentScope::Write);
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
        if (! $this->isActive($request)) {
            return;
        }

        if ($current === ContentStatus::Published || $incoming === ContentStatus::Published) {
            $this->assertPublishAllowed($request);

            return;
        }

        $this->assertHasScope($request, McpContentScope::Write);
    }

    /**
     * status 専用更新は publish を要求する
     *
     * @param Request $request HTTP リクエスト
     */
    public function assertStatusChange(Request $request): void
    {
        $this->assertPublishAllowed($request);
    }

    /**
     * サイト公開許可と publish scope の両方を要求する
     *
     * @param Request $request HTTP リクエスト
     */
    private function assertPublishAllowed(Request $request): void
    {
        if (! $this->isActive($request)) {
            return;
        }

        if (! $this->publish->allowsPublish()) {
            abort(403, __('admin.errors.content_mcp_publish_disabled'));
        }

        $this->assertHasScope($request, McpContentScope::Publish);
    }

    /**
     * 指定 scope を持たなければ 403
     *
     * @param Request         $request HTTP リクエスト
     * @param McpContentScope $scope   必要 scope
     */
    private function assertHasScope(Request $request, McpContentScope $scope): void
    {
        if (! $this->isActive($request)) {
            return;
        }

        if (! in_array($scope->value, $this->scopes($request), true)) {
            abort(403, __('admin.errors.forbidden'));
        }
    }

    /**
     * Request に載った scope 一覧
     *
     * @param Request $request HTTP リクエスト
     * @return list<string>
     */
    private function scopes(Request $request): array
    {
        $scopes = $request->attributes->get(self::ATTR_SCOPES, []);
        if (! is_array($scopes)) {
            return [];
        }

        return array_values(array_filter(
            $scopes,
            static fn (mixed $scope): bool => is_string($scope) && $scope !== '',
        ));
    }
}
