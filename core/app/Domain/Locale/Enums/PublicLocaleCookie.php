<?php

declare(strict_types=1);

namespace App\Domain\Locale\Enums;

/**
 * 訪問者 locale 選択 Cookie 名（Web が書き込み）
 */
enum PublicLocaleCookie: string
{
    case Visitor = 'shocotte_public_locale';
}
