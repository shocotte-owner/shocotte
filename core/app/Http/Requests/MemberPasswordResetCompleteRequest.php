<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Member\Policies\MemberPasswordPolicyFactory;
use App\Http\Requests\Concerns\PreparesWireInput;
use App\Rules\MemberPassword;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 会員パスワード再設定確定の入力検証（Model CRUD 外の認証フロー）
 */
class MemberPasswordResetCompleteRequest extends FormRequest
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
        return ['email', 'token', 'password', 'password_confirmation'];
    }

    /**
     * @param  MemberPasswordPolicyFactory $policyFactory パスワード方針生成
     * @return array<string, mixed>
     */
    public function rules(MemberPasswordPolicyFactory $policyFactory): array
    {
        return [
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', new MemberPassword($policyFactory)],
            'password_confirmation' => ['required', 'string'],
        ];
    }
}
