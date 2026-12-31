<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

/** 本人用セキュリティ操作のためパスワードと現在の追加認証を確認する */
final readonly class AdminSecurityReauthentication
{
    /** 本人用の再認証要求 */
    public const string SESSION_KEY = 'admin.security.reauthentication';

    /**
     * @param AdminAuthSessionChallenges $challenges  確認要求
     * @param AdminTwoFactorRequirement  $requirement 全体の認証条件
     * @param AdminTotp                  $totp        認証アプリ
     * @param AdminLoginEmailGuard       $guard       リカバリーコード
     * @param AdminSecurityEmail         $email       メール送信と照合
     * @param AdminSecurityLimiter       $limiter     試行制限
     * @param ActivityLogWriteService    $log         操作履歴
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminTwoFactorRequirement $requirement, private AdminTotp $totp, private AdminLoginEmailGuard $guard, private AdminSecurityEmail $email, private AdminSecurityLimiter $limiter, private ActivityLogWriteService $log) {}

    /**
     * transaction とユーザー行ロックの中で実行する
     *
     * @param User        $actor    本人
     * @param string      $password パスワード
     * @param string|null $code     追加コード
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function execute(User $actor, string $password, ?string $code, ?string $clientIp): array
    {
        if (! Hash::check($password, (string) $actor->getAuthPassword())) {
            $this->limiter->fail($actor);

            return ['status' => 'invalidPassword'];
        }
        $challenge = $this->challenges->open($actor, self::SESSION_KEY, AdminAuthChallengeType::SecurityReauth);
        $bypass = $this->requirement->expectedCondition($actor) === AdminSessionAuthCondition::SuperuserEnvironment;
        if (! $this->requirement->enabled() || $bypass) {
            if ($bypass && $this->requirement->enabled()) {
                $this->log->log('admin.two_factor.environment_bypass', $actor, ['operation' => 'securityReauth', 'method' => $this->requirement->method()->value], $actor->id, $clientIp);
            }

            return $this->complete($actor);
        }
        if ($code === null || $code === '') {
            if ($this->requirement->method() === AdminTwoFactorMethod::Email) {
                return $this->email->send($actor, AdminAuthChallengeType::SecurityReauth, self::SESSION_KEY);
            }
            $this->challenges->create($actor, AdminAuthChallengeType::SecurityReauth, self::SESSION_KEY, (int) config('shocotte.admin_two_factor.email.challenge_ttl_seconds'));

            return ['status' => 'codeRequired', 'method' => $this->requirement->method()->value];
        }

        return $this->verify($actor, $challenge, $code, $clientIp);
    }

    /**
     * 現在の認証方式か単回のリカバリーコードを照合する
     *
     * @param User                    $actor     本人
     * @param AdminAuthChallenge|null $challenge 要求
     * @param string                  $code      コード
     * @param string|null             $clientIp  接続元
     * @return array<string, mixed>
     */
    private function verify(User $actor, ?AdminAuthChallenge $challenge, string $code, ?string $clientIp): array
    {
        if ($challenge === null || $challenge->verified_at !== null) {
            return ['status' => 'ineligible'];
        }
        $recovery = $this->guard->matchingRecovery($actor, $code);
        if ($recovery !== null) {
            $recovery->forceFill(['used_at' => now()])->save();
            $this->log->log('admin.two_factor.recovery_code_used', $actor, ['operation' => 'security', 'method' => $this->requirement->method()->value], $actor->id, $clientIp);
            $this->complete($actor);

            return ['status' => 'reauthenticated', 'notice' => 'recoveryUsed'];
        }
        $valid = match ($this->requirement->method()) {
            AdminTwoFactorMethod::Email => $this->email->matches($challenge, $code),
            AdminTwoFactorMethod::Totp => $this->totpMatches($actor, $code),
        };
        if (! $valid) {
            $this->challenges->reject($challenge);
            $this->limiter->fail($actor);
            $this->log->log('admin.two_factor.verification_failed', $actor, ['operation' => 'securityReauth', 'method' => $this->requirement->method()->value], $actor->id, $clientIp);

            return ['status' => 'invalidCode'];
        }

        return $this->complete($actor);
    }

    /**
     * @param User $actor 本人
     * @return array<string, mixed>
     */
    private function complete(User $actor): array
    {
        $challenge = $this->challenges->create($actor, AdminAuthChallengeType::SecurityReauth, self::SESSION_KEY, (int) config('shocotte.admin_two_factor.proof_ttl_seconds'));
        $challenge->forceFill(['verified_at' => now()])->save();

        return ['status' => 'reauthenticated'];
    }

    /**
     * @param User   $actor 本人
     * @param string $code  コード
     */
    private function totpMatches(User $actor, string $code): bool
    {
        $credential = AdminTwoFactorCredential::query()->where('user_id', $actor->id)->whereNotNull('confirmed_at')->lockForUpdate()->first();
        $step = $credential === null ? null : $this->totp->matchingStep($credential->secret, $code, now()->getTimestamp(), $credential->last_used_step);
        if ($step === null || $credential === null) {
            return false;
        }
        $credential->forceFill(['last_used_step' => $step])->save();

        return true;
    }
}
