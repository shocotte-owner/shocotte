<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 管理ログインの追加認証コード
 */
class AdminLoginChallengeVerifyRequest extends FormRequest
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
        return ['code'];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:200'],
        ];
    }
}
