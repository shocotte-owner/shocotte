import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';

/**
 * 記事一覧 1 行の publishedAt サンプルを変えた HTML
 *
 * @param sample 日付サンプル
 */
function articleListHtmlWithDateSample(sample: string): string {
  return `<!-- page.article-list.html -->
<div class="space-y-4">
  <h1 data-shocotte-slot="page-title" class="text-2xl font-bold">一覧</h1>
  <ul data-shocotte-slot="articles" class="divide-y divide-border">
    <li class="py-6">
      <time data-shocotte-bind="article.publishedAt" class="text-sm text-muted">${sample}</time>
      <a
        data-shocotte-bind-href="article.slug"
        data-shocotte-bind="article.title"
        class="font-medium"
      >タイトル</a>
    </li>
  </ul>
  <nav data-shocotte-slot="pagination" class="pt-4"></nav>
</div>`;
}

describe('theme-import/convert — publishedAt sample', () => {
  /** 日本語サンプルは主言語上書きマップになる */
  it('emits primary override from a 年月日 sample', () => {
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.article-list',
      html: articleListHtmlWithDateSample('2026年3月15日'),
    });

    assert.match(
      jsx,
      /formatPublishedDate\(article\.publishedAt, publishedDatePatternsWithDefaults\("YYYY年M月DD日", publicI18n\.primaryLocale\), publicI18n\.locale/,
    );
    assert.doesNotMatch(jsx, /YYYY\.MM\.DD/);
  });

  /** スラッシュ区切りもサンプルどおり主言語上書き */
  it('emits primary override from a YYYY/MM/DD sample', () => {
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.article-list',
      html: articleListHtmlWithDateSample('2026/03/15'),
    });

    assert.match(
      jsx,
      /formatPublishedDate\(article\.publishedAt, publishedDatePatternsWithDefaults\("YYYY\/MM\/DD", publicI18n\.primaryLocale\), publicI18n\.locale/,
    );
  });

  /** 日付に見えないサンプルは上書きなし（同梱翻訳） */
  it('omits pattern override when the sample is not a date', () => {
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.article-list',
      html: articleListHtmlWithDateSample('公開日'),
    });

    assert.match(
      jsx,
      /formatPublishedDate\(article\.publishedAt, undefined, publicI18n\.locale/,
    );
    assert.doesNotMatch(jsx, /publishedDatePatternsWithDefaults/);
    assert.doesNotMatch(jsx, /YYYY\.MM\.DD/);
  });
});
