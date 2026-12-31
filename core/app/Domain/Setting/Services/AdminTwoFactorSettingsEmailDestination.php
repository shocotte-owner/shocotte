<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminAuthSessionChallenges;
use App\Domain\Authorization\Services\AdminLoginEmailService;
use App\Models\User;

/** 変更先メールの受信と、初回のリカバリーコード保管を確認する */
final readonly class AdminTwoFactorSettingsEmailDestination
{
    /** 変更先の確認要求 */
    public const string CHALLENGE_KEY = 'admin.two_factor_destination_challenge';

    /**
     * @param AdminAuthSessionChallenges        $challenges  本人と期限の確認
     * @param AdminTwoFactorSettingsPreparation $preparation 未確定情報
     * @param AdminLoginEmailService            $email       メール送信
     * @param AdminAuthCodeMac                  $codeMac     メールコード
     */
    public function __construct(private AdminAuthSessionChallenges $challenges, private AdminTwoFactorSettingsPreparation $preparation, private AdminLoginEmailService $email, private AdminAuthCodeMac $codeMac) {}

    /**
     * 登録メールへ確認コードを送る
     *
     * @param User $actor 操作者
     * @return array<string, mixed>
     */
    public function start(User $actor): array
    {
        $this->preparation->begin(AdminTwoFactorMethod::Email->value);
        $challenge = $this->challenges->create($actor, AdminAuthChallengeType::SettingsDestination, self::CHALLENGE_KEY,
            (int) config('shocotte.admin_two_factor.email.challenge_ttl_seconds'));
        $this->email->deliverInitial($challenge, $actor);
        $at = strpos($actor->email, '@');

        return [
            'status' => 'codeRequired',
            'method' => AdminTwoFactorMethod::Email->value,
            'maskedDestination' => $at === false ? '***' : mb_substr($actor->email, 0, 1).'***'.substr($actor->email, $at),
        ];
    }

    /**
     * 受信コードを確認し、必要ならリカバリーコードを一度だけ返す
     *
     * @param User   $actor 操作者
     * @param string $code  受信コード
     * @return array<string, mixed>
     */
    public function confirm(User $actor, string $code): array
    {
        $challenge = $this->challenges->open($actor, self::CHALLENGE_KEY, AdminAuthChallengeType::SettingsDestination);
        if ($challenge === null || ! is_string($challenge->code_hmac) || ! $this->challenges->emailFresh($challenge)) {
            return ['status' => 'ineligible'];
        }
        if (! $this->codeMac->matches((string) $challenge->id, $code, $challenge->code_hmac)) {
            $this->challenges->reject($challenge);

            return ['status' => 'invalidCode'];
        }

        return $this->preparation->verified($actor, $challenge, AdminTwoFactorMethod::Email->value);
    }
}
