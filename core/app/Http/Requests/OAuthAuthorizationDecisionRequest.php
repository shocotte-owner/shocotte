<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/**
 * OAuth 同意の許可／拒否入力
 */
class OAuthAuthorizationDecisionRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * 認可済みセッション利用者のみ
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return [
            'authorization_id',
        ];
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'authorization_id' => ['required', 'string'],
        ];
    }
}
