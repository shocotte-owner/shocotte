<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Enums;

/**
 * 公開slug解決結果の種別
 */
enum PublicContentKind: string
{
    case Page = 'page';
    case ArticlesHub = 'articles_hub';
    case Form = 'form';
}
