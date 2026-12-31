import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertTopPageHtml } from '../../theme-import/convert-top-page-html';
import { lintTopPageModeRegions } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-top-page-html', () => {
  /** valid page.top はモード別 JSX を返す */
  it('converts page.top into page and article mode jsx', () => {
    const html = readThemeImportFixturePath('valid/page.top.html');
    const converted = convertTopPageHtml({
      slug: 'e2e-import',
      html,
    });

    assert.match(converted.pageModeJsx, /e2e-import-top-page--page/);
    assert.match(converted.pageModeJsx, /\{p\.page\.title}/);
    assert.match(converted.pageModeJsx, /bodyHtml/);
    assert.match(converted.articleModeJsx, /e2e-import-top-page--article/);
    assert.match(converted.articleModeJsx, /\{p\.article\.title}/);
    assert.match(converted.articleModeJsx, /bodyHtml/);
  });

  /** top-page スロットを article 領域に置くと拒否する */
  it('rejects top-page slots in article mode region', () => {
    const html = `<section data-shocotte-top-mode="page" class="space-y-4">
  <h1 data-shocotte-slot="top-page-title"></h1>
</section>
<section data-shocotte-top-mode="article" class="space-y-4">
  <h1 data-shocotte-slot="top-page-title"></h1>
</section>`;
    const violations = lintTopPageModeRegions({
      html,
      fileName: 'page.top.html',
    });

    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'top_mode.slot_not_allowed'),
      ),
      violations.join('\n'),
    );
  });

  /** モード領域が欠けると拒否する */
  it('rejects missing top mode sections', () => {
    const violations = lintTopPageModeRegions({
      html: '<section data-shocotte-top-mode="page"></section>',
      fileName: 'page.top.html',
    });

    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'top_mode.missing'),
      ),
      violations.join('\n'),
    );
  });
});
