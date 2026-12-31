<?php

declare(strict_types=1);

namespace App\Rules;

use App\Support\MediaUploadPolicy;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

/** config ベースのメディア upload 検証（MIME + サイズ上限 KB） */
final class MediaUploadFileRule implements ValidationRule
{
    /**
     * 検証実行
     *
     * @param  string  $attribute 属性名.
     * @param  mixed   $value     入力値.
     * @param  Closure $fail      失敗コールバック.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            return;
        }

        foreach (MediaUploadPolicy::validateFile($value, $attribute) as $message) {
            $fail($message);
        }
    }
}
