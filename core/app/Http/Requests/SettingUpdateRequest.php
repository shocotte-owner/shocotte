<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * サイト設定一括更新の入力検証
 */
class SettingUpdateRequest extends FormRequest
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
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'string'],
            'memberRegistrationLegalRequestMemberReconsent' => ['sometimes', 'boolean'],
        ];
    }
}
