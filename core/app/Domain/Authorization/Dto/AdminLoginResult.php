<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Models\User;

/**
 * 管理ログイン結果
 */
final readonly class AdminLoginResult
{
    /**
     * @param  AdminLoginOutcome             $outcome          結果区分
     * @param  User|null                     $user             認証ユーザー（成功時）
     * @param  AuthenticatedUserResult|null  $authenticated    権限付き出力状態（成功時）
     * @param  string|null                   $sessionKey       成功時にセッションへ載せるキー
     * @param  AdminLoginChallengeState|null $challenge        追加認証が必要なときの要求
     * @param  AdminSessionAuthProof|null    $proof            省略ログインで載せる完了証明
     * @param  boolean                       $recoveryCodeUsed リカバリーコードを消費したか
     */
    public function __construct(
        public AdminLoginOutcome $outcome,
        public ?User $user = null,
        public ?AuthenticatedUserResult $authenticated = null,
        public ?string $sessionKey = null,
        public ?AdminLoginChallengeState $challenge = null,
        public ?AdminSessionAuthProof $proof = null,
        public bool $recoveryCodeUsed = false,
    ) {}
}
