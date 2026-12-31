<?php

declare(strict_types=1);

namespace App\Support;

/**
 * 取込パッケージ直下の追加 CSS（任意。tokens.css の末尾へ足す）
 */
final class ThemeTokensAppend
{
    public const string FILE_NAME = 'tokens.append.css';

    /**
     * 追加 CSS のファイル名か
     *
     * @param  string $fileName ベース名
     */
    public static function isFileName(string $fileName): bool
    {
        return $fileName === self::FILE_NAME;
    }
}
