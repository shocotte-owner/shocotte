<?php

declare(strict_types=1);

namespace App\Domain\Media\Dto;

use App\Enums\Visibility;

/**
 * 運用 HTML 1 件と、配信してよい公開範囲・管理の参照先
 *
 * serveAs が null のときは保存されているが今の公開面には出ていない（配信しない）
 */
final readonly class MediaHtmlReference
{
    /**
     * @param string                                          $html    HTML または JSON 内の文字列
     * @param Visibility|null                                 $serveAs 配信時の公開範囲
     * @param array{type: string, url: string, label: string} $usedIn  管理一覧の参照
     */
    public function __construct(
        public string $html,
        public ?Visibility $serveAs,
        public array $usedIn,
    ) {}
}
