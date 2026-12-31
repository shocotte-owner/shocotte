<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Support\ThemeImportPartUploadRules;
use App\Support\ThemeImportSlug;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

/**
 * テーマ HTML 取り込み（multipart）
 */
final class ThemeImportRequest extends FormRequest
{
    /**
     * 認可は ability ミドルウェアが担う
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
            'slug' => ['nullable', 'string', 'max:64'],
            'name' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'parts' => ['required', 'array', 'min:1'],
            'parts.*' => ['required', 'file', 'max:10240'],
            'partsPaths' => ['nullable', 'array'],
            'partsPaths.*' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * 部品相対パス宣言（parts と同じ順）
     *
     * @return array<int, string|null>
     */
    public function declaredPartPaths(): array
    {
        /** @var array<int, mixed> $raw */
        $raw = $this->input('partsPaths', []);
        if (! is_array($raw)) {
            return [];
        }

        $paths = [];
        foreach ($raw as $index => $value) {
            $paths[(int) $index] = is_string($value) ? $value : null;
        }

        return $paths;
    }

    /**
     * slug 形式を追加検証する
     *
     * @param  Validator $validator バリデータ
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            /** @var list<UploadedFile> $parts */
            $parts = $this->file('parts', []);

            foreach (
                ThemeImportPartUploadRules::validateMultipartParts(
                    $parts,
                    $this->declaredPartPaths(),
                ) as $key => $messages
            ) {
                $validator->errors()->add($key, $messages[0] ?? '');
            }

            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $slug = trim((string) $this->input('slug', ''));
            if ($slug === '') {
                return;
            }

            try {
                ThemeImportSlug::assertValid($slug);
            } catch (\InvalidArgumentException $exception) {
                $validator->errors()->add('slug', $exception->getMessage());
            }
        });
    }
}
