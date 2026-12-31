import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { lintHomeArticlesChromeI18nInHtml } from '../../theme-import/lint-part-html-home-articles-i18n';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html-home-articles-i18n', () => {
  /** articles 枠の見出し直書きを拒否する */
  it('rejects plain heading text in articles top section', () => {
    const html = `<section data-shocotte-top-section="articles">
  <h2>公開中のストーリー</h2>
  <a href="/articles">すべて見る →</a>
  <div data-shocotte-slot="articles"><article>x</article></div>
</section>`;

    const violations = lintHomeArticlesChromeI18nInHtml(html, 'page.home.html');
    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'i18n.home_articles_chrome_needs_key',
        ),
      ),
    );
  });

  /** i18n-key と製品文言は許可する */
  it('allows i18n-key headings and product view-all text', () => {
    const html = `<section data-shocotte-top-section="articles">
  <h2 data-shocotte-i18n-key="home.articlesTitle">公開中のストーリー</h2>
  <a href="/articles">すべて見る →</a>
  <div data-shocotte-slot="articles"><article>サンプル</article></div>
</section>`;

    assert.deepEqual(
      lintHomeArticlesChromeI18nInHtml(html, 'page.home.html'),
      [],
    );
  });
});

describe('theme-import/convert-part-html — home articles chrome', () => {
  /** articles 枠見出しは ts、すべて見るは t になる */
  it('emits ts for articles title and t for view all', () => {
    const jsx = convertThemePartHtml({
      slug: 'sample',
      partId: 'page.home',
      skipLint: true,
      html: `<div>
  <div data-shocotte-top-section="html"><div data-shocotte-slot="top-html-body"></div></div>
  <section data-shocotte-top-section="articles" class="wrap">
    <h2 data-shocotte-i18n-key="home.articlesTitle">公開中のストーリー</h2>
    <a href="/articles">すべて見る →</a>
    <div data-shocotte-slot="articles">
      <article>
        <a data-shocotte-bind="article.title" data-shocotte-bind-href="article.slug">t</a>
      </article>
    </div>
  </section>
</div>`,
    });

    assert.match(jsx, /\{ts\('home\.articlesTitle'\)}/);
    assert.match(jsx, /\{t\('ui\.articles\.viewAll'\)}/);
    assert.doesNotMatch(jsx, /公開中のストーリー/);
    assert.doesNotMatch(jsx, /すべて見る/);
  });
});
