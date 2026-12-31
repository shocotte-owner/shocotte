<?php

declare(strict_types=1);

namespace App\Enums;

/** 記事・固定ページの公開範囲 */
enum Visibility: string
{
    /** 誰でも閲覧可能 */
    case Public = 'public';

    /** 会員（ログイン済み）限定 */
    case Member = 'member';
}
