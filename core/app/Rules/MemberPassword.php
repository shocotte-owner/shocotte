<?php

declare(strict_types=1);

namespace App\Rules;

use App\Domain\Member\Policies\MemberPasswordPolicyFactory;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * 会員パスワード方針に基づく検証ルール
 */
final class MemberPassword implements ValidationRule
{
    /**
     * @param  MemberPasswordPolicyFactory $policyFactory パスワード方針生成
     */
    public function __construct(private MemberPasswordPolicyFactory $policyFactory) {}

    /**
     * 検証実行
     *
     * @param  string  $attribute 属性名.
     * @param  mixed   $value     入力値.
     * @param  Closure $fail      失敗コールバック.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        unset($attribute);

        if (! is_string($value)) {
            return;
        }

        $policy = $this->policyFactory->current();
        foreach ($policy->validationFailuresForPlainPassword($value) as $message) {
            $fail($message);
        }
    }
}
