import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/lint-part-html-footer-binds', () => {
  /** footer スロット使用時は公開フッター設定 bind が必須 */
  it('rejects layout.shell footer without required CMS bind keys', () => {
    const html = readThemeImportFixturePath(
      'invalid/missing-footer-bind.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'layout.footer_missing_bind'),
      ),
      result.violations.join('\n'),
    );
    assert.equal(
      result.violations.filter((v) =>
        themeImportViolationHasCode(v, 'layout.footer_missing_bind'),
      ).length,
      2,
    );
  });

  /** footer スロットが無い layout は footer bind を要求しない */
  it('does not require footer binds when footer slot is omitted', () => {
    const html = `<!-- layout.shell.html -->
<div class="theme-e2e-import flex min-h-screen flex-col">
  <header><div data-shocotte-slot="user-menu"></div></header>
  <main data-shocotte-slot="children"></main>
</div>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      !result.violations.some((v) =>
        themeImportViolationHasCode(v, 'layout.footer_missing_bind'),
      ),
      result.violations.join('\n'),
    );
  });
});
