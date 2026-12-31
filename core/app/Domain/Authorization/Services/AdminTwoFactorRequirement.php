<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\Setting;
use App\Models\User;

/**
 * サイトの二段階認証が有効かと、そのユーザーに今必要な証明条件
 *
 * ON/OFF は settings 行を読む。未登録のときは OFF。
 */
final class AdminTwoFactorRequirement
{
    /**
     * @param  AdminTwoFactorEnvironment            $environment     環境変数の判定
     * @param  AdminTwoFactorSettingsVersionService $settingsVersion 設定版
     */
    public function __construct(
        private readonly AdminTwoFactorEnvironment $environment,
        private readonly AdminTwoFactorSettingsVersionService $settingsVersion,
    ) {}

    /** サイトの二段階認証が ON か。値が 1 のときだけ ON */
    public function enabled(): bool
    {
        $value = Setting::query()->whereKey(AdminTwoFactorSettingKey::Enabled->value)->value('value');

        return $value === '1';
    }

    /** 現在の認証方式。不明な値と未設定は TOTP */
    public function method(): AdminTwoFactorMethod
    {
        $value = Setting::query()->whereKey(AdminTwoFactorSettingKey::Method->value)->value('value');

        return AdminTwoFactorMethod::tryFrom(is_string($value) ? $value : '')
            ?? AdminTwoFactorMethod::Totp;
    }

    /** 設定版 */
    public function settingsVersion(): int
    {
        return $this->settingsVersion->current();
    }

    /**
     * このユーザーの完了証明が持つべき条件
     *
     * 環境変数による省略はスーパーユーザ本人だけ。管理者ロールには広げない。
     *
     * @param User $user 対象
     */
    public function expectedCondition(User $user): AdminSessionAuthCondition
    {
        if ($user->isSuperuser() && $this->environment->superuserDisabled()) {
            return AdminSessionAuthCondition::SuperuserEnvironment;
        }

        return match ($this->method()) {
            AdminTwoFactorMethod::Totp => AdminSessionAuthCondition::Totp,
            AdminTwoFactorMethod::Email => AdminSessionAuthCondition::Email,
        };
    }
}
