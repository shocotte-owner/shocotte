<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開サイト閲覧者のHTTP認証状態と訪問者 locale
 */
final readonly class PublicSiteViewer
{
    /**
     * @param boolean $authenticated Cookie認証済みか
     * @param string  $visitorLocale 訪問者向けコンテンツの表示 locale
     */
    public function __construct(
        public bool $authenticated,
        public string $visitorLocale = 'ja',
    ) {}
}
