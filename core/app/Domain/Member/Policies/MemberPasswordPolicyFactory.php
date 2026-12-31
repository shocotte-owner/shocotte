<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberPasswordSettingKey;

/**
 * 現在のサイト設定から会員パスワード方針を組み立てる
 */
final readonly class MemberPasswordPolicyFactory
{
    /**
     * @param  SettingReadService $settingRead 設定読取
     */
    public function __construct(private SettingReadService $settingRead) {}

    /**
     * 現在のサイト設定に対応する方針を返す
     */
    public function current(): MemberPasswordPolicy
    {
        $rawMin = $this->settingRead->value(MemberPasswordSettingKey::MinLength->value);
        $min = (int) ($rawMin ?? MemberPasswordSettingKey::MinLength->configuredDefault() ?? '8');

        return new MemberPasswordPolicy(
            MemberPasswordPolicy::clampMinLength($min),
            $this->flag(MemberPasswordSettingKey::RequireLetter),
            $this->flag(MemberPasswordSettingKey::RequireNumber),
            $this->flag(MemberPasswordSettingKey::RequireSymbol),
        );
    }

    /**
     * @param  MemberPasswordSettingKey $key トグル設定キー
     */
    private function flag(MemberPasswordSettingKey $key): bool
    {
        $value = $this->settingRead->value($key->value) ?? $key->configuredDefault();

        return $value === '1';
    }
}
