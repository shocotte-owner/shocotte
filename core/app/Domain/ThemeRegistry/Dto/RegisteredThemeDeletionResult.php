<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Dto;

/**
 * 登録済みテーマ削除の結果
 */
final readonly class RegisteredThemeDeletionResult
{
    /**
     * @param  boolean $activeThemeReset 削除に伴い active_theme を default に戻したか
     * @param  boolean $reflectRequested 公開反映のバックグラウンド起動に成功したか
     */
    public function __construct(
        public bool $activeThemeReset,
        public bool $reflectRequested = false,
    ) {}
}
