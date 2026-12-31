<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 管理 UI 言語（users.admin_locale）更新
 */
class AdminLocaleUpdateRequest extends FormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        $user = $this->user();

        return $user instanceof User && $user->canAccessBackend();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'adminLocale' => ['nullable', 'string', 'max:64'],
        ];
    }

    /**
     * Wire camel → snake
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('adminLocale')) {
            return;
        }

        $legacy = $this->input('admin_locale');
        if ($legacy !== null) {
            $this->merge(['adminLocale' => $legacy]);
        }
    }
}
