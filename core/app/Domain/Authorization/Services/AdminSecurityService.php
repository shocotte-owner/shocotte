<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSecurityOperation;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

/** 本人用操作の利用資格と公開する状態を解決する */
final readonly class AdminSecurityService
{
    /**
     * @param AdminTwoFactorRequirement  $requirement 全体設定
     * @param AdminAuthSessionChallenges $challenges  確認要求
     * @param AdminSecurityProof         $proof       再認証の時刻
     * @param BackendAccessService       $backend     管理利用資格
     */
    public function __construct(private AdminTwoFactorRequirement $requirement, private AdminAuthSessionChallenges $challenges, private AdminSecurityProof $proof, private BackendAccessService $backend) {}

    /**
     * @param integer $actorId 認証済み本人の ID
     *
     * @throws AuthorizationException 管理利用資格がない場合
     */
    public function actor(int $actorId): User
    {
        $actor = User::query()->whereKey($actorId)->lockForUpdate()->firstOrFail();
        if ($actor->isLoginDisabled() || ! $this->backend->allows($actor)) {
            throw new AuthorizationException;
        }

        return $actor;
    }

    /**
     * @param User $actor 本人
     */
    public function proof(User $actor): ?AdminAuthChallenge
    {
        $challenge = $this->challenges->open($actor, AdminSecurityReauthentication::SESSION_KEY, AdminAuthChallengeType::SecurityReauth);

        return $this->proof->confirmed($challenge) ? $challenge : null;
    }

    /**
     * @param User $actor 本人
     * @return array<string, mixed>
     */
    public function state(User $actor): array
    {
        $enabled = $this->requirement->enabled();
        $method = $this->requirement->method();

        return [
            'status' => 'state', 'enabled' => $enabled, 'method' => $method->value,
            'enrolled' => AdminTwoFactorCredential::query()->where('user_id', $actor->id)->whereNotNull('confirmed_at')->exists(),
            'recoveryCodesRemaining' => AdminTwoFactorRecoveryCode::query()->where('user_id', $actor->id)->whereNull('used_at')->count(),
            'reauthenticated' => $this->proof($actor) !== null,
            'canEnroll' => $enabled && $method === AdminTwoFactorMethod::Totp,
            'canRegenerate' => $enabled,
            'canConfirmEmail' => $enabled && $method === AdminTwoFactorMethod::Email,
            'environmentBypass' => $enabled && $this->requirement->expectedCondition($actor) === AdminSessionAuthCondition::SuperuserEnvironment,
        ];
    }

    /**
     * @param AdminSecurityOperation $operation 操作
     */
    public function allows(AdminSecurityOperation $operation): bool
    {
        return match ($operation) {
            AdminSecurityOperation::EnrollmentStart, AdminSecurityOperation::EnrollmentConfirm, AdminSecurityOperation::EnrollmentAcknowledge => $this->requirement->enabled() && $this->requirement->method() === AdminTwoFactorMethod::Totp,
            AdminSecurityOperation::EmailSend, AdminSecurityOperation::EmailConfirm => $this->requirement->enabled() && $this->requirement->method() === AdminTwoFactorMethod::Email,
            AdminSecurityOperation::Regenerate => $this->requirement->enabled(),
            default => true,
        };
    }
}
