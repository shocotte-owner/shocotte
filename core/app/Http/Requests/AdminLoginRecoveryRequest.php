<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** パスワード確認後に入力する単回の復旧コード */
class AdminLoginRecoveryRequest extends FormRequest
{
    /** 本人とブラウザーは要求の照合で検証する */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['code' => ['required', 'string', 'regex:/\A[0-9a-f]{64}\z/i']];
    }
}
