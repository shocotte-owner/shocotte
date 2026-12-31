import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html article-list operational i18n', () => {
  /** page.article-list で articleList.title / lead は拒否する */
  it('rejects articleList.title and lead i18n keys on page.article-list', () => {
    const html = `<div class="space-y-4">
  <h1 data-shocotte-i18n-key="articleList.title">x</h1>
  <p data-shocotte-i18n-key="articleList.lead">y</p>
</div>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
      manifestStrings: {
        'articleList.title': { ja: 'x', en: 'x' },
        'articleList.lead': { ja: 'y', en: 'y' },
      },
    });
    const operational = result.violations.filter((v) =>
      themeImportViolationHasCode(v, 'i18n.article_list_operational_key'),
    );
    assert.equal(operational.length, 2, result.violations.join('\n'));
  });
});
