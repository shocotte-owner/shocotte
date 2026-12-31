<?php

declare(strict_types=1);

namespace App\Http\Requests\OAuth;

use App\Domain\McpOAuth\Enums\McpHttpRateKind;
use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * MCP HTTP 回数消費の入力
 */
class ConsumeMcpHttpRateRequest extends FormRequest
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
            'kind',
            'resource',
        ];
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'kind' => ['required', 'string', Rule::enum(McpHttpRateKind::class)],
            'resource' => ['required', 'string', 'max:2048'],
        ];
    }

    /**
     * 入力の kind を Enum にする
     */
    public function rateKind(): McpHttpRateKind
    {
        return McpHttpRateKind::from($this->string('kind')->toString());
    }
}
