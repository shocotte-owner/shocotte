<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Models\User;

/** 既存の認証情報を残したまま本人の認証アプリを再登録する */
final readonly class AdminSecurityEnrollment
{
    /** 登録要求 */
    public const string SESSION_KEY = 'admin.security.enrollment';

    /** 保管確認待ちのコードハッシュ */
    public const string PENDING_KEY = 'admin.security.pending';

    /**
     * @param AdminAuthSessionChallenges $challenges  要求
     * @param AdminTotp                  $totp        認証アプリ
     * @param AdminTotpQr                $qr          ローカル QR
     * @param AdminRecoveryCodeGenerator $codes       コード生成
     * @param AdminAuthCodeMac           $mac         コードハッシュ
     * @param AdminSecurityCredentials   $credentials 確定処理
     * @param AdminSecurityLimiter       $limiter     試行制限
     * @param ActivityLogWriteService    $log         操作履歴
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminTotp $totp, private AdminTotpQr $qr, private AdminRecoveryCodeGenerator $codes, private AdminAuthCodeMac $mac, private AdminSecurityCredentials $credentials, private AdminSecurityLimiter $limiter, private ActivityLogWriteService $log) {}

    /**
     * @param User $actor 本人
     * @return array<string, mixed>
     */
    public function start(User $actor): array
    {
        session()->forget(self::PENDING_KEY);
        $secret = $this->totp->generateSecret();
        $this->challenges->create($actor, AdminAuthChallengeType::SecurityEnrollment, self::SESSION_KEY, (int) config('shocotte.admin_two_factor.totp.enrollment_ttl_seconds'), $secret);
        $uri = $this->totp->provisioningUri($secret, (string) config('app.name'), $actor->email);

        return ['status' => 'enrollment', 'manualKey' => $secret, 'qrSvg' => $this->qr->svg($uri)];
    }

    /**
     * @param User        $actor    本人
     * @param string      $code     確認コード
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function confirm(User $actor, string $code, ?string $clientIp): array
    {
        $challenge = $this->challenges->open($actor, self::SESSION_KEY, AdminAuthChallengeType::SecurityEnrollment);
        if ($challenge === null || $challenge->verified_at !== null || ! is_string($challenge->pending_secret)) {
            return ['status' => 'ineligible'];
        }
        $step = $this->totp->matchingStep($challenge->pending_secret, $code, now()->getTimestamp(), null);
        if ($step === null) {
            $this->challenges->reject($challenge);
            $this->limiter->fail($actor);
            $this->log->log('admin.two_factor.verification_failed', $actor, ['operation' => 'securityEnrollment', 'method' => 'totp'], $actor->id, $clientIp);

            return ['status' => 'invalidCode'];
        }
        $challenge->forceFill(['verified_at' => now()])->save();
        $codes = $this->codes->generate();
        session()->put(self::PENDING_KEY, ['challengeId' => $challenge->id, 'hashes' => array_map($this->mac->hashHighEntropyCode(...), $codes), 'step' => $step]);

        return ['status' => 'recoveryCodes', 'recoveryCodes' => $codes];
    }

    /**
     * @param User        $actor    本人
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function acknowledge(User $actor, ?string $clientIp): array
    {
        $challenge = $this->challenges->open($actor, self::SESSION_KEY, AdminAuthChallengeType::SecurityEnrollment);
        $pending = session(self::PENDING_KEY);
        if ($challenge === null || $challenge->verified_at === null || $challenge->pending_secret === null || ! is_array($pending) || ($pending['challengeId'] ?? null) !== $challenge->id) {
            return ['status' => 'ineligible'];
        }
        /** @var array{challengeId: int, hashes: list<string>, step: int} $pending */

        return $this->credentials->enroll($actor, $challenge, $pending['hashes'], $pending['step'], $clientIp);
    }
}
