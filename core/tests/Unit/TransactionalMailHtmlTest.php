<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Mail\Dto\ResolvedTransactionalMail;
use App\Domain\Mail\Support\TransactionalMailHtml;
use Tests\TestCase;

/**
 * メール HTML は危険な要素を落とし、案内の段落はタグの文字にしない
 */
final class TransactionalMailHtmlTest extends TestCase
{
    /**
     * 段落は残し、script と javascript リンクは落とす
     */
    public function test_fragment_keeps_paragraphs_and_drops_scripts(): void
    {
        $html = TransactionalMailHtml::fragment(
            '<p>振込名義</p><script>alert(1)</script><a href="javascript:alert(2)">bad</a>',
        );

        $this->assertStringContainsString('<p>振込名義</p>', $html);
        $this->assertStringNotContainsString('<script', $html);
        $this->assertStringNotContainsString('alert(1)', $html);
        $this->assertStringNotContainsString('javascript:', $html);
    }

    /**
     * プレーンテキストにタグを残さない
     */
    public function test_plain_drops_tags(): void
    {
        $this->assertSame(
            '振込名義',
            TransactionalMailHtml::plain('<p>振込名義</p>'),
        );
    }

    /**
     * 振込案内の段落は HTML メールでタグのまま文字にならない
     */
    public function test_layout_renders_bank_instructions_as_html(): void
    {
        $mail = new ResolvedTransactionalMail(
            subject: '受付',
            preheader: '受付',
            siteName: 'Shocotte',
            accentColor: '#0f766e',
            introHtml: '<p>受付しました。</p>',
            footerHtml: '',
            transactionalFooterHtml: '',
            rows: [[
                'label' => '振込案内',
                'value' => '<p>振込名義はご注文者名でお願いします。</p><script>alert(1)</script>',
            ]],
        );

        $html = view('mail.layouts.transactional', ['mail' => $mail])->render();
        $text = view('mail.layouts.transactional-plain', ['mail' => $mail])->render();

        $this->assertStringContainsString('<p>振込名義はご注文者名でお願いします。</p>', $html);
        $this->assertStringNotContainsString('&lt;p&gt;', $html);
        $this->assertStringNotContainsString('<script', $html);
        $this->assertStringContainsString('振込名義はご注文者名でお願いします。', $text);
        $this->assertStringNotContainsString('<p>', $text);
    }
}
