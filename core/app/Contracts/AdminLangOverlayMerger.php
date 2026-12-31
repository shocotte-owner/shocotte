<?php

declare(strict_types=1);

namespace App\Contracts;

/**
 * 管理画面 admin 辞書へモジュール翻訳オーバーレイをマージする
 */
interface AdminLangOverlayMerger
{
    /**
     * 指定 locale の admin グループへ展開済みオーバーレイを載せる
     *
     * @param string $locale 適用 locale
     */
    public function mergeIntoAdmin(string $locale): void;
}
