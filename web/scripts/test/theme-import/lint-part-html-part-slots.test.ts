import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html part slot boundaries', () => {
  /** page.article-list で page.home 専用スロットは拒否する */
  it('rejects site-title slot on page.article-list', () => {
    const html =
      '<div class="space-y-4"><h1 data-shocotte-slot="site-title"></h1></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** page.article-detail で一覧用 page-title は拒否する */
  it('rejects page-title slot on page.article-detail', () => {
    const html =
      '<article class="space-y-4"><h1 data-shocotte-slot="page-title"></h1></article>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-detail',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** page.static で記事詳細用 article-title は拒否する */
  it('rejects article-title slot on page.static', () => {
    const html =
      '<article class="space-y-4"><h1 data-shocotte-slot="article-title"></h1></article>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.static',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** page.articles-hub で一覧用 page-title は拒否する */
  it('rejects page-title slot on page.articles-hub', () => {
    const html =
      '<div class="space-y-6"><h1 data-shocotte-slot="page-title"></h1></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** page.form で固定ページ用 static-title は拒否する */
  it('rejects static-title slot on page.form', () => {
    const html =
      '<div class="space-y-6"><h1 data-shocotte-slot="static-title"></h1></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.form',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** page.top でハブ用 hub-title は拒否する */
  it('rejects hub-title slot on page.top', () => {
    const html = `<section data-shocotte-top-mode="page">
  <h1 data-shocotte-slot="hub-title"></h1>
</section>
<section data-shocotte-top-mode="article">
  <h1 data-shocotte-slot="top-article-title"></h1>
</section>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.top',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });
});

describe('theme-import/lint-part-html binds', () => {
  /** 未知 bind キーは error */
  it('detects unknown bind key', () => {
    const html =
      '<div><span data-shocotte-bind="article.unknownField">x</span></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'bind.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** 未知 bind-href キーは error */
  it('detects unknown bind-href key', () => {
    const html =
      '<a data-shocotte-bind-href="article.unknown" href="/articles/x">x</a>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'bind_href.unknown'),
      ),
      result.violations.join('\n'),
    );
  });
});
