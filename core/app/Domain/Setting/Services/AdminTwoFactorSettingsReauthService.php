<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminAuthSessionChallenges;
use App\Domain\Authorization\Services\AdminLoginEmailGuard;
use App\Domain\Authorization\Services\AdminLoginEmailService;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * 認証設定を変える前の、現在のパスワードと追加認証
 */
final readonly class AdminTwoFactorSettingsReauthService
{
    /** メール方式の再認証で使う要求 */
    public const string CHALLENGE_KEY = 'admin.two_factor_reauth_challenge';

    /**
     * @param  AdminTwoFactorRequirement         $requirement 現在の方式
     * @param  AdminTwoFactorSettingsProof       $proofs      直近の証明
     * @param  AdminTwoFactorSettingsProofWriter $writer      証明の記録
     * @param  AdminTotp                         $totp        現在の認証アプリ
     * @param  AdminLoginEmailGuard              $emailGuard  リカバリーコード
     * @param  AdminLoginEmailService            $email       メールコードの送信
     * @param  AdminAuthCodeMac                  $codeMac     メールコードの照合
     * @param AdminAuthSessionChallenges        $challenges  要求の照合
     * @param ActivityLogWriteService           $activityLog 操作履歴
     */
    public function __construct(
        private AdminTwoFactorRequirement $requirement,
        private AdminTwoFactorSettingsProof $proofs,
        private AdminTwoFactorSettingsProofWriter $writer,
        private AdminTotp $totp,
        private AdminLoginEmailGuard $emailGuard,
        private AdminLoginEmailService $email,
        private AdminAuthCodeMac $codeMac,
        private AdminAuthSessionChallenges $challenges,
        private ActivityLogWriteService $activityLog,
    ) {}

    /**
     * パスワードを確認し、必要な現在の追加認証まで進める
     *
     * @param  User        $actor    操作者
     * @param  string      $password 現在のパスワード
     * @param  string|null $code     現在の確認コード
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>
     */
    public function execute(User $actor, string $password, ?string $code, ?string $clientIp): array
    {
        return DB::transaction(function () use ($actor, $password, $code, $clientIp): array {
            $actor = User::query()->whereKey($actor->id)->lockForUpdate()->firstOrFail();
            if (! $this->allow($actor, $clientIp)) {
                return ['status' => 'tooManyAttempts'];
            }
            if (! $this->passwordMatches($actor, $password)) {
                return ['status' => 'invalidPassword'];
            }
            if ($this->requirement->enabled() && $this->requirement->expectedCondition($actor) === AdminSessionAuthCondition::SuperuserEnvironment) {
                $this->activityLog->log('admin.two_factor.environment_bypass', $actor, ['operation' => 'settingsReauth'], $actor->id, $clientIp);
            }
            if (! $this->requirement->enabled() || $this->proofs->additionalFresh($actor, $this->requirement->settingsVersion())) {
                $this->writer->writeReauth($actor, false);

                return ['status' => 'reauthenticated'];
            }
            if ($this->requirement->method() === AdminTwoFactorMethod::Email) {
                return $this->emailStep($actor, $code);
            }

            return $this->totpStep($actor, $code);
        });
    }

    /**
     * @param  User        $actor    操作者
     * @param  string|null $clientIp クライアント IP
     */
    private function allow(User $actor, ?string $clientIp): bool
    {
        $limiter = new RateLimiter(Cache::store('database'));
        $ip = $clientIp === null || $clientIp === '' ? 'unknown' : $clientIp;
        $key = 'admin-settings-reauth:'.$actor->id.'|'.$ip;
        $max = (int) config('shocotte.admin_two_factor.password_attempts_per_identifier');
        if ($limiter->tooManyAttempts($key, $max)) {
            return false;
        }
        $limiter->hit($key, (int) config('shocotte.admin_two_factor.password_attempts_per_identifier_decay_seconds'));

        return true;
    }

    /**
     * @param  User   $actor    操作者
     * @param  string $password 現在のパスワード
     */
    private function passwordMatches(User $actor, string $password): bool
    {
        $hash = $actor->getAuthPassword();

        return is_string($hash) && $hash !== '' && Hash::check($password, $hash);
    }

    /**
     * @param  User        $actor 操作者
     * @param  string|null $code  受信コード
     * @return array<string, mixed>
     */
    private function emailStep(User $actor, ?string $code): array
    {
        if ($code === null || $code === '') {
            return $this->sendEmail($actor);
        }
        $challenge = $this->challenges->open($actor, self::CHALLENGE_KEY, AdminAuthChallengeType::SettingsReauth);
        if ($challenge === null || ! is_string($challenge->code_hmac) || ! $this->challenges->emailFresh($challenge)) {
            return ['status' => 'ineligible'];
        }
        if (! $this->codeMac->matches((string) $challenge->id, $code, $challenge->code_hmac)) {
            $this->challenges->reject($challenge);

            return ['status' => 'invalidCode'];
        }
        $challenge->forceFill(['consumed_at' => now(), 'code_hmac' => null])->save();
        session()->forget(self::CHALLENGE_KEY);
        $this->writer->writeReauth($actor);

        return ['status' => 'reauthenticated'];
    }

    /**
     * @param  User $actor 操作者
     * @return array<string, mixed>
     */
    private function sendEmail(User $actor): array
    {
        $challenge = $this->challenges->create($actor, AdminAuthChallengeType::SettingsReauth, self::CHALLENGE_KEY,
            (int) config('shocotte.admin_two_factor.email.challenge_ttl_seconds'));
        $this->email->deliverInitial($challenge, $actor);
        session()->put(self::CHALLENGE_KEY, $challenge->id);

        $at = strpos($actor->email, '@');

        return [
            'status' => 'codeRequired',
            'method' => AdminTwoFactorMethod::Email->value,
            'maskedDestination' => $at === false ? '***' : mb_substr($actor->email, 0, 1).'***'.substr($actor->email, $at),
        ];
    }

    /**
     * @param  User        $actor 操作者
     * @param  string|null $code  認証アプリまたはリカバリーコード
     * @return array<string, mixed>
     */
    private function totpStep(User $actor, ?string $code): array
    {
        if ($code === null || $code === '') {
            return ['status' => 'codeRequired', 'method' => AdminTwoFactorMethod::Totp->value];
        }
        $credential = AdminTwoFactorCredential::query()
            ->where('user_id', $actor->id)
            ->whereNotNull('confirmed_at')
            ->lockForUpdate()->first();
        $step = $credential instanceof AdminTwoFactorCredential
            ? $this->totp->matchingStep($credential->secret, $code, now()->getTimestamp(), $credential->last_used_step)
            : null;
        if ($step !== null && $credential instanceof AdminTwoFactorCredential) {
            $credential->forceFill(['last_used_step' => $step])->save();
            $this->writer->writeReauth($actor);

            return ['status' => 'reauthenticated'];
        }
        $matched = $this->emailGuard->matchingRecovery($actor, $code);
        if ($matched === null) {
            return ['status' => 'invalidCode'];
        }
        $matched->forceFill(['used_at' => now()])->save();
        $this->writer->writeReauth($actor);

        return ['status' => 'reauthenticated'];
    }
}
