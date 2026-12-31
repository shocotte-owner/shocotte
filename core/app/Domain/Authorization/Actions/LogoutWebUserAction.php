<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Services\AdminSingleSessionService;
use App\Domain\Authorization\Services\WebAuthenticationService;
use App\Domain\McpOAuth\Services\McpOAuthGrantService;
use App\Models\User;

/** Web ガードのログアウト（操作履歴付き） */
final readonly class LogoutWebUserAction
{
    /**
     * @param  ActivityLogWriteService   $activityLogWrite  操作履歴書き込み
     * @param  WebAuthenticationService  $webAuthentication Web認証
     * @param  AdminSingleSessionService $singleSession     管理セッションキー解除
     * @param  McpOAuthGrantService      $mcpGrants         MCP 認可の失効
     */
    public function __construct(
        private ActivityLogWriteService $activityLogWrite,
        private WebAuthenticationService $webAuthentication,
        private AdminSingleSessionService $singleSession,
        private McpOAuthGrantService $mcpGrants,
    ) {}

    /**
     * @param  User|null   $user     ログアウト対象（未ログインならログなし）
     * @param  string|null $clientIp クライアント IP（操作履歴用）
     */
    public function execute(?User $user, ?string $clientIp = null): void
    {
        if ($user !== null) {
            $this->activityLogWrite->log(
                'auth.logout',
                $user,
                actorId: $user->id,
                clientIp: $clientIp,
            );
            if ($user->canAccessBackend()) {
                $this->singleSession->clear($user);
                $this->mcpGrants->revokeForUser($user->id);
            }
        }

        $this->webAuthentication->logout();
    }
}
