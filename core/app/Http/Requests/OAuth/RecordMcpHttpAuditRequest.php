<?php

declare(strict_types=1);

namespace App\Http\Requests\OAuth;

use App\Domain\McpOAuth\Enums\McpHttpAuditKind;
use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * MCP HTTP 監査記録の入力
 */
class RecordMcpHttpAuditRequest extends FormRequest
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
            'result',
            'toolName',
            'subjectId',
        ];
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'kind' => ['required', 'string', Rule::enum(McpHttpAuditKind::class)],
            'resource' => ['required', 'string', 'max:2048'],
            'result' => ['required', 'string', 'max:64'],
            'toolName' => [
                'nullable',
                'string',
                'max:128',
                Rule::requiredIf(
                    $this->string('kind')->toString() === McpHttpAuditKind::Tool->value,
                ),
            ],
            'subjectId' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * 入力の kind を Enum にする
     */
    public function auditKind(): McpHttpAuditKind
    {
        return McpHttpAuditKind::from($this->string('kind')->toString());
    }
}
