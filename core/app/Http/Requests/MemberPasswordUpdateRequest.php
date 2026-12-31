<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Member\Policies\MemberPasswordPolicyFactory;
use App\Http\Requests\Concerns\PreparesWireInput;
use App\Rules\MemberPassword;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 会員パスワード変更の入力検証
 */
class MemberPasswordUpdateRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return ['current_password', 'password', 'password_confirmation'];
    }

    /**
     * @param  MemberPasswordPolicyFactory $policyFactory パスワード方針生成
     * @return array<string, mixed>
     */
    public function rules(MemberPasswordPolicyFactory $policyFactory): array
    {
        return [
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', new MemberPassword($policyFactory)],
        ];
    }
}
