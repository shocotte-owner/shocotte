<?php

declare(strict_types=1);

namespace App\Domain\Locale\Enums;

/**
 * 訪問者 locale を Web から Core へ伝える HTTP ヘッダ
 */
enum PublicLocaleHeader: string
{
    case Visitor = 'X-Shocotte-Public-Locale';
}
