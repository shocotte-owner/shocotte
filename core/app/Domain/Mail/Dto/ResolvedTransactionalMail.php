<?php

declare(strict_types=1);

namespace App\Domain\Mail\Dto;

/**
 * レンダリング済みトランザクションメール文面
 */
final readonly class ResolvedTransactionalMail
{
    /**
     * @param  string                                    $subject                 件名
     * @param  string                                    $preheader               プレヘッダ
     * @param  string                                    $siteName                サイト名
     * @param  string                                    $accentColor             アクセント色
     * @param  string                                    $introHtml               導入 HTML
     * @param  string                                    $footerHtml              フッター HTML
     * @param  string                                    $transactionalFooterHtml 共通末尾 HTML
     * @param  TransactionalMailCta|null                 $action                  CTA
     * @param  list<array{label: string, value: string}> $rows                    送信項目
     */
    public function __construct(
        public string $subject,
        public string $preheader,
        public string $siteName,
        public string $accentColor,
        public string $introHtml,
        public string $footerHtml,
        public string $transactionalFooterHtml,
        public ?TransactionalMailCta $action = null,
        public array $rows = [],
    ) {}
}
