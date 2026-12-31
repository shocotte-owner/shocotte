import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/lint-part-html-footer-link-columns', () => {
  /** footer-link-columns 使用時は列テンプレ必須 */
  it('rejects empty footer-link-columns slot', () => {
    const html = readThemeImportFixturePath(
      'invalid/empty-footer-link-columns.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'invalid',
      partId: 'layout.shell',
      html,
      fileName: 'layout.shell.html',
    });

    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'footer_link_columns.empty_template'),
      ),
    );
  });

  /** footer-link-columns 使用時は列・リンク bind 必須 */
  it('rejects footer link column without required bind keys', () => {
    const html = readThemeImportFixturePath(
      'invalid/missing-footer-link-bind.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'invalid',
      partId: 'layout.shell',
      html,
      fileName: 'layout.shell.html',
    });

    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'footer_link_columns.missing_bind'),
      ),
    );
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'footer_link_columns.missing_bind_href'),
      ),
    );
  });

  /** footer-link-columns 無しはリンク列 bind を要求しない */
  it('does not require footer link columns when slot is omitted', () => {
    const html = readThemeImportFixturePath(
      'invalid/missing-footer-bind.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'invalid',
      partId: 'layout.shell',
      html,
      fileName: 'layout.shell.html',
    });

    assert.equal(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'footer_link_columns.empty_template'),
      ),
      false,
    );
  });
});
