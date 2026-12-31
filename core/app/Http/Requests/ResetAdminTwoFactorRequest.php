<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/** 他者リセットの理由 */
class ResetAdminTwoFactorRequest extends FormRequest
{
    use PreparesWireInput;

    /** 認可は Policy が検証する */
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
        return ['reason' => ['required', 'string', 'max:1000']];
    }
}
