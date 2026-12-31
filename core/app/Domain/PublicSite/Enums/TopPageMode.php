<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Enums;

/**
 * TOP ページの表示モード（セクション列または固定ページ全体）
 */
enum TopPageMode: string
{
    case Sections = 'sections';
    case Page = 'page';

    /**
     * @param string|null $value 設定値
     */
    public static function fromSetting(?string $value): self
    {
        return match ($value) {
            self::Page->value => self::Page,
            default => self::Sections,
        };
    }
}
