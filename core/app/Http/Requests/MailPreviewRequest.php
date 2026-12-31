<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * トランザクションメールプレビュー用入力
 */
class MailPreviewRequest extends FormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'settings' => ['nullable', 'array'],
            'settings.*' => ['nullable', 'string'],
            'formTitle' => ['sometimes', 'nullable', 'string', 'max:200'],
            'pageFooter' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'previewLocale' => ['sometimes', 'nullable', 'string', 'max:20'],
        ];
    }
}
