<?php

declare(strict_types=1);

namespace App\Http\Requests\OAuth;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/**
 * MCP resource token 検証の入力
 */
class ValidateResourceAccessTokenRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * 常に許可（トークン自体で判定する）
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
        return [
            'resource',
        ];
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'resource' => ['required', 'string', 'max:2048'],
        ];
    }
}
