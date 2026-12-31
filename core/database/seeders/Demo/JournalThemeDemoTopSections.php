<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use App\Domain\PublicSite\Enums\TopSectionType;
use JsonException;

/**
 * journal テーマ TOP セクション JSON（html 表紙 + articles）
 *
 * bodyHtml の class はテーマの cms-html-source と揃える
 */
final class JournalThemeDemoTopSections
{
    /**
     * html 1 行 + articles 1 行の top_sections JSON
     *
     * @param  string $mastheadSrc 表紙画像の公開 URL（/storage/...）
     *
     * @throws JsonException JSON encode failed
     */
    public static function buildJson(string $mastheadSrc): string
    {
        $src = htmlspecialchars($mastheadSrc, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return json_encode([
            [
                'id' => 'journal-html-masthead',
                'type' => TopSectionType::Html->value,
                'bodyHtml' => [
                    'ja' => self::mastheadHtmlJa($src),
                    'en' => self::mastheadHtmlEn($src),
                ],
            ],
            [
                'id' => 'journal-articles',
                'type' => TopSectionType::Articles->value,
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    /**
     * TOP 表紙 html（日本語）
     *
     * @param  string $src エスケープ済み画像 URL
     */
    private static function mastheadHtmlJa(string $src): string
    {
        return <<<HTML
<section class="journal-top-masthead">
  <figure class="journal-top-masthead__figure">
    <img class="journal-top-masthead__img" src="{$src}" alt="" />
  </figure>
  <p class="journal-top-masthead__lede">余白と活字で、読み物のリズムをつくる。</p>
  <p class="journal-top-masthead__dek">カテゴリ別の記事ハブとヘッダーナビで、エディトリアルな一覧の感触を確かめられます。</p>
</section>
HTML;
    }

    /**
     * TOP 表紙 html（英語）
     *
     * @param  string $src エスケープ済み画像 URL
     */
    private static function mastheadHtmlEn(string $src): string
    {
        return <<<HTML
<section class="journal-top-masthead">
  <figure class="journal-top-masthead__figure">
    <img class="journal-top-masthead__img" src="{$src}" alt="" />
  </figure>
  <p class="journal-top-masthead__lede">Whitespace and type set the rhythm of reading.</p>
  <p class="journal-top-masthead__dek">Category-based article hubs and header navigation create an editorial browsing experience.</p>
</section>
HTML;
    }
}
