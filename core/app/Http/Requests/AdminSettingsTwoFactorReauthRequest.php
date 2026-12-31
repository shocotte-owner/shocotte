<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * 認証設定を変える前の再認証
 */
class AdminSettingsTwoFactorReauthRequest extends FormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'password' => ['required', 'string', 'max:200'],
            'code' => ['sometimes', 'nullable', 'string', 'max:200'],
        ];
    }
}
