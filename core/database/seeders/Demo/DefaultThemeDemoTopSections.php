<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use JsonException;

/**
 * default テーマ向け TOP セクション（cms-html-source の class と対応）
 */
final class DefaultThemeDemoTopSections
{
    /**
     * TOP html + articles の JSON
     *
     * @throws JsonException JSON encode failed
     */
    public static function buildJson(): string
    {
        return json_encode([
            [
                'id' => 'default-html-intro',
                'type' => 'html',
                'bodyHtml' => [
                    'ja' => <<<'HTML'
<section class="default-top-intro">
  <h1 class="default-top-title">Shocotte Demo</h1>
  <p class="default-top-lead">シンプルなヘッダーと読みやすい本文幅で、記事・固定ページ・フォームの基本を確かめられます。</p>
</section>
HTML,
                    'en' => <<<'HTML'
<section class="default-top-intro">
  <h1 class="default-top-title">Shocotte Demo</h1>
  <p class="default-top-lead">Explore articles, pages, and forms in a clean layout with a simple header and comfortable reading width.</p>
</section>
HTML,
                ],
            ],
            [
                'id' => 'default-articles',
                'type' => 'articles',
                'limit' => 10,
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
