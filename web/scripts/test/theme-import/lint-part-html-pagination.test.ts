/**
 * page.article-list / page.articles-hub の pagination スロット必須
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

const LIST_WITHOUT_PAGINATION = `<!-- page.article-list.html -->
<div>
  <h1 data-shocotte-slot="page-title">一覧</h1>
  <ul data-shocotte-slot="articles">
    <li>
      <a data-shocotte-bind-href="article.slug" data-shocotte-bind="article.title">t</a>
    </li>
  </ul>
</div>`;

const LIST_WITH_PAGINATION = `<!-- page.article-list.html -->
<div>
  <h1 data-shocotte-slot="page-title">一覧</h1>
  <ul data-shocotte-slot="articles">
    <li>
      <a data-shocotte-bind-href="article.slug" data-shocotte-bind="article.title">t</a>
    </li>
  </ul>
  <nav data-shocotte-slot="pagination" class="pt-4"></nav>
</div>`;

describe('theme-import/lint-part-html-pagination', () => {
  /** 一覧に pagination が無いと拒否 */
  it('rejects page.article-list without pagination slot', () => {
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html: LIST_WITHOUT_PAGINATION,
    });

    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'pagination.missing_slot'),
      ),
      result.violations.join('\n'),
    );
  });

  /** ハブに pagination が無いと拒否 */
  it('rejects page.articles-hub without pagination slot', () => {
    const hubHtml = LIST_WITHOUT_PAGINATION.replace(
      'page.article-list',
      'page.articles-hub',
    )
      .replace('page-title', 'hub-title')
      .replace('articles', 'hub-articles');

    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html: hubHtml,
    });

    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'pagination.missing_slot'),
      ),
      result.violations.join('\n'),
    );
  });

  /** pagination があれば list-map 以外で落ちない */
  it('accepts page.article-list with pagination slot', () => {
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html: LIST_WITH_PAGINATION,
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'pagination.missing_slot'),
      ),
      false,
      result.violations.join('\n'),
    );
  });

  /** page.home の articles には pagination 必須にしない */
  it('does not require pagination on page.home', () => {
    const homeHtml = `<!-- page.home.html -->
<div>
  <section data-shocotte-top-section="html">
    <div data-shocotte-slot="top-html-body"></div>
  </section>
  <section data-shocotte-top-section="articles">
    <h2 data-shocotte-i18n-key="home.articlesTitle">記事</h2>
    <ul data-shocotte-slot="articles">
      <li>
        <a data-shocotte-bind-href="article.slug" data-shocotte-bind="article.title">t</a>
      </li>
    </ul>
  </section>
</div>`;

    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.home',
      html: homeHtml,
      manifestStrings: {
        ja: { 'home.articlesTitle': '記事' },
        en: { 'home.articlesTitle': 'Articles' },
      },
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'pagination.missing_slot'),
      ),
      false,
      result.violations.join('\n'),
    );
  });
});
