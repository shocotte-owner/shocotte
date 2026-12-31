<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 会員プロフィール更新の入力検証
 */
class MemberProfileUpdateRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return ['name', 'email'];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'email'],
        ];
    }
}
