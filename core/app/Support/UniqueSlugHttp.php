<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Validation\ValidationException;

/** slug 重複を HTTP validation エラーへ変換する */
final class UniqueSlugHttp
{
    /**
     * slug フィールドの unique 違反として ValidationException を投げる
     *
     * @throws ValidationException 常に slug unique validation を投げる.
     */
    public static function throwConflict(): never
    {
        throw ValidationException::withMessages([
            'slug' => [__('validation.unique', ['attribute' => 'slug'])],
        ]);
    }
}
