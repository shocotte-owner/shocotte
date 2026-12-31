<?php

declare(strict_types=1);

namespace App\Enums;

/** 記事・固定ページの公開ステータス */
enum ContentStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
}
