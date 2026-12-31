<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Http\Requests\Concerns\PreparesWireInput;
use Illuminate\Foundation\Http\FormRequest;

/**
 * 会員規約再同意の入力検証
 */
class MemberRegistrationLegalConsentRequest extends FormRequest
{
    use PreparesWireInput;

    /**
     * @return list<string>
     */
    protected function wireInputKeys(): array
    {
        return ['agree_privacy', 'agree_terms'];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'agree_privacy' => ['required', 'accepted'],
            'agree_terms' => ['required', 'accepted'],
        ];
    }
}
