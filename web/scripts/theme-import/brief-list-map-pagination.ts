/**
 * ブリーフの list-map／pagination 節
 */

/**
 * articles / hub-articles list-map と pagination 必須の説明行
 */
export function buildThemeBriefListMapAndPaginationLines(): string[] {
  return [
    '**リスト（`articles` / `hub-articles` スロット）:** コンテナ内に **1 行分の `<li>` テンプレ** を書き、動的フィールドへ bind を付けます。変換器が `articles.data.map` で展開します。',
    '',
    '**ページ送り（`page.article-list` / `page.articles-hub`）:** `data-shocotte-slot="pagination"` を **必須** で置きます（list-map の下など）。見た目 class は部品 HTML。中身は製品の `PublicPagination`（`?page=`）。1 ページしか無いときは非表示。`page.home` の articles 枠には付けません。',
    '',
    '```html',
    '<ul data-shocotte-slot="articles">',
    '  <li class="py-4">',
    '    <a data-shocotte-bind-href="article.slug" data-shocotte-bind="article.title" class="font-medium">見出しサンプル</a>',
    '    <p data-shocotte-bind="article.excerpt" class="text-sm text-muted">抜粋サンプル</p>',
    '  </li>',
    '</ul>',
    '<nav data-shocotte-slot="pagination" class="pt-4"></nav>',
    '```',
    '',
  ];
}
