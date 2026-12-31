<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

use App\Domain\PublicSite\Enums\TopSectionType;

/**
 * TOP セクション 1 件（内部ドメイン。API 出力は Resource 経由）
 */
final readonly class TopSection
{
    /**
     * @param string         $id       セクション ID
     * @param TopSectionType $type     種別
     * @param string         $bodyHtml 通常 HTML 本文
     * @param integer|null   $limit    Articles セクションの表示件数（未指定は解決時に既定）
     */
    public function __construct(
        public string $id,
        public TopSectionType $type,
        public string $bodyHtml = '',
        public ?int $limit = null,
    ) {}
}
