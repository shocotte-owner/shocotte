<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domain\Authorization\Enums\AdminSecurityOperation;
use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/** 本人用の操作で受けるパスワード・確認コード */
class AdminSecurityRequest extends FormRequest
{
    use PreparesWireInput;

    /** Cookie と管理利用資格は middleware が検証する */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return [];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $fields = match ($this->route('operation')) {
            AdminSecurityOperation::Reauthenticate->value => ['password' => ['required', 'string', 'max:200'], 'code' => ['sometimes', 'nullable', 'string', 'max:200']],
            AdminSecurityOperation::EnrollmentConfirm->value, AdminSecurityOperation::EmailConfirm->value => ['code' => ['required', 'string', 'max:200']],
            default => [],
        };

        return $fields + ['userId' => ['prohibited'], 'user_id' => ['prohibited'], 'method' => ['prohibited'], 'enabled' => ['prohibited']];
    }
}
