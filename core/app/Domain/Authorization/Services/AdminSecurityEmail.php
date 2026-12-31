<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Models\AdminAuthChallenge;
use App\Models\User;

/** 本人用コードの送信間隔・回数・有効期限を検証する */
final readonly class AdminSecurityEmail
{
    /**
     * @param AdminAuthSessionChallenges $challenges 用途別の要求
     * @param AdminLoginEmailService     $mail       コード送信
     * @param AdminAuthCodeMac           $mac        コード照合
     * @param AdminSecurityLimiter       $limiter    試行制限
     * @param ActivityLogWriteService    $log        操作履歴
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminLoginEmailService $mail, private AdminAuthCodeMac $mac, private AdminSecurityLimiter $limiter, private ActivityLogWriteService $log) {}

    /**
     * @param User                   $actor 本人
     * @param AdminAuthChallengeType $type  要求の用途
     * @param string                 $key   セッションキー
     * @return array<string, mixed>
     */
    public function send(User $actor, AdminAuthChallengeType $type, string $key): array
    {
        $challenge = $this->challenges->open($actor, $key, $type);
        if ($challenge !== null && $challenge->verified_at === null) {
            if ($challenge->send_count >= (int) config('shocotte.admin_two_factor.email.max_sends')) {
                return ['status' => 'tooManyAttempts'];
            }
            if ($challenge->last_sent_at !== null && $challenge->last_sent_at->greaterThan(now()->subSeconds((int) config('shocotte.admin_two_factor.email.resend_interval_seconds')))) {
                return ['status' => 'resendTooSoon'];
            }
        } else {
            $challenge = $this->challenges->create($actor, $type, $key, (int) config('shocotte.admin_two_factor.email.challenge_ttl_seconds'));
        }
        $this->mail->deliverInitial($challenge, $actor);

        return ['status' => 'codeRequired', 'method' => 'email', 'maskedDestination' => $this->mail->stateFor($challenge, $actor, null)->maskedDestination];
    }

    /**
     * @param AdminAuthChallenge $challenge 要求
     * @param string             $code      コード
     */
    public function matches(AdminAuthChallenge $challenge, string $code): bool
    {
        return $challenge->verified_at === null && $this->challenges->emailFresh($challenge) && is_string($challenge->code_hmac)
            && $this->mac->matches((string) $challenge->id, $code, $challenge->code_hmac);
    }

    /**
     * @param User        $actor    本人
     * @param string      $code     受信コード
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function confirm(User $actor, string $code, ?string $clientIp): array
    {
        $challenge = $this->challenges->open($actor, 'admin.security.email', AdminAuthChallengeType::SecurityEmail);
        if ($challenge === null) {
            return ['status' => 'ineligible'];
        }
        if (! $this->matches($challenge, $code)) {
            $this->challenges->reject($challenge);
            $this->limiter->fail($actor);
            $this->log->log('admin.two_factor.verification_failed', $actor, ['operation' => 'securityEmail', 'method' => 'email'], $actor->id, $clientIp);

            return ['status' => 'invalidCode'];
        }
        $challenge->forceFill(['consumed_at' => now(), 'code_hmac' => null])->save();
        $proof = $this->challenges->open($actor, AdminSecurityReauthentication::SESSION_KEY, AdminAuthChallengeType::SecurityReauth);
        $proof?->forceFill(['consumed_at' => now()])->save();
        $this->log->log('admin.two_factor.email_confirmed', $actor, ['method' => 'email'], $actor->id, $clientIp);

        return ['status' => 'completed'];
    }
}
