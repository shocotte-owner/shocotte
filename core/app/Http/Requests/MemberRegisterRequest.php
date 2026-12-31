<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Member\Policies\MemberPasswordPolicyFactory;
use App\Http\Requests\Concerns\PreparesWireInput;
use App\Rules\MemberPassword;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 会員登録の入力検証
 */
class MemberRegisterRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return ['email', 'password', 'name', 'agree_privacy', 'agree_terms'];
    }

    /**
     * @param  MemberPasswordPolicyFactory $policyFactory パスワード方針生成
     * @return array<string, mixed>
     */
    public function rules(MemberPasswordPolicyFactory $policyFactory): array
    {
        return [
            'email' => ['required', 'email'],
            'password' => ['required', 'string', new MemberPassword($policyFactory)],
            'name' => ['nullable', 'string', 'max:255'],
            'agree_privacy' => ['sometimes', 'accepted'],
            'agree_terms' => ['sometimes', 'accepted'],
        ];
    }
}
