<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Rules\MediaUploadFileRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * メディアアップロードの入力検証（単一 file または複数 files）
 *
 * Wire キー変換は不要（file / files は Model CRUD 外）
 */
class MediaUploadRequest extends FormRequest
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
        $uploadedFileRules = ['file', new MediaUploadFileRule];

        return [
            'file' => ['required_without:files', 'nullable', ...$uploadedFileRules],
            'files' => ['required_without:file', 'nullable', 'array', 'min:1', 'max:50'],
            'files.*' => ['required', ...$uploadedFileRules],
            'duplicateAction' => ['nullable', 'string', Rule::in(['overwrite', 'saveAsNew'])],
            'overwriteMediaId' => [
                'nullable',
                'integer',
                Rule::requiredIf(fn (): bool => $this->input('duplicateAction') === 'overwrite'),
                'exists:media,id',
            ],
        ];
    }
}
