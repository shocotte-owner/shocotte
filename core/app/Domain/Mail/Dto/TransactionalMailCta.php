<?php

declare(strict_types=1);

namespace App\Domain\Mail\Dto;

/**
 * トランザクションメールの CTA ボタン
 */
final readonly class TransactionalMailCta
{
    /**
     * @param  string $label   ボタン文言
     * @param  string $url     リンク URL
     * @param  string $urlHint URL 貼り付け案内
     */
    public function __construct(
        public string $label,
        public string $url,
        public string $urlHint = '',
    ) {}
}
