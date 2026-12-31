<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminAuthSessionChallenges;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Authorization\Services\AdminTotpQr;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;

/** 変更先の TOTP を確認し、秘密鍵は設定保存まで要求内だけに置く */
final readonly class AdminTwoFactorSettingsTotpDestination
{
    /**
     * @param AdminAuthSessionChallenges        $challenges  期限と本人の照合
     * @param AdminTwoFactorSettingsPreparation $preparation 未確定情報
     * @param AdminTotp                         $totp        TOTP
     * @param AdminTotpQr                       $qr          ローカル QR
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminTwoFactorSettingsPreparation $preparation, private AdminTotp $totp, private AdminTotpQr $qr) {}

    /**
     * 登録済みならコード入力、未登録なら QR を返す
     *
     * @param User $actor 操作者
     * @return array<string, mixed>
     */
    public function start(User $actor): array
    {
        $this->preparation->begin(AdminTwoFactorMethod::Totp->value);
        $confirmed = AdminTwoFactorCredential::query()->where('user_id', $actor->id)->whereNotNull('confirmed_at')->exists();
        $secret = $confirmed ? null : $this->totp->generateSecret();
        $this->challenges->create($actor, AdminAuthChallengeType::SettingsDestination, AdminTwoFactorSettingsEmailDestination::CHALLENGE_KEY,
            (int) config('shocotte.admin_two_factor.totp.enrollment_ttl_seconds'), $secret);
        if ($secret === null) {
            return ['status' => 'codeRequired', 'method' => AdminTwoFactorMethod::Totp->value];
        }

        return [
            'status' => 'enrollment',
            'method' => AdminTwoFactorMethod::Totp->value,
            'manualKey' => $secret,
            'qrSvg' => $this->qr->svg($this->totp->provisioningUri($secret, (string) config('app.name'), $actor->email)),
        ];
    }

    /**
     * 準備中または既存の認証アプリを一度だけ確認する
     *
     * @param User   $actor 操作者
     * @param string $code  認証コード
     * @return array<string, mixed>
     */
    public function confirm(User $actor, string $code): array
    {
        $challenge = $this->challenges->open($actor, AdminTwoFactorSettingsEmailDestination::CHALLENGE_KEY, AdminAuthChallengeType::SettingsDestination);
        if ($challenge === null || $challenge->verified_at !== null || session(AdminTwoFactorSettingsPreparation::METHOD_KEY) !== AdminTwoFactorMethod::Totp->value
            || is_array(session(AdminTwoFactorSettingsPreparation::PENDING_KEY))) {
            return ['status' => 'ineligible'];
        }
        $credential = AdminTwoFactorCredential::query()->where('user_id', $actor->id)->whereNotNull('confirmed_at')->lockForUpdate()->first();
        $secret = $challenge->pending_secret ?? $credential?->secret;
        if (! is_string($secret)) {
            return ['status' => 'ineligible'];
        }
        $step = $this->totp->matchingStep($secret, $code, now()->getTimestamp(), $credential?->last_used_step);
        if ($step === null) {
            $this->challenges->reject($challenge);

            return ['status' => 'invalidCode'];
        }
        if ($credential !== null && $challenge->pending_secret === null) {
            $credential->forceFill(['last_used_step' => $step])->save();
        }

        return $this->preparation->verified($actor, $challenge, AdminTwoFactorMethod::Totp->value, $step);
    }
}
