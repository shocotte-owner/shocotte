<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * モジュール zip アップロードの入力検証
 */
class ModuleArchiveUploadRequest extends FormRequest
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
        $maxKilobytes = max(1, (int) config('shocotte.modules.max_upload_kilobytes', 51200));

        return [
            'file' => ['required', 'file', 'mimes:zip', 'max:'.$maxKilobytes],
        ];
    }
}
