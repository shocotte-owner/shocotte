import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html — form-view', () => {
  /** form-part-row があるとき form.part.label bind が必須 */
  it('requires form.part.label bind on form-part-row template', () => {
    const html = `<!-- page.form.html -->
<form data-shocotte-slot="form-view" class="space-y-6">
  <div data-shocotte-slot="form-part-row" class="space-y-2">
    <label class="block text-sm">お名前</label>
    <div data-shocotte-slot="form-part-field"></div>
  </div>
</form>`;
    const result = lintThemePartHtml({
      slug: 'demo',
      partId: 'page.form',
      html,
      fileName: 'page.form.html',
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'form_view.missing_bind'),
      ),
      true,
    );
  });

  /** form-part-row には form-part-field スロットが必須 */
  it('requires form-part-field slot inside form-part-row', () => {
    const html = `<!-- page.form.html -->
<form data-shocotte-slot="form-view" class="space-y-6">
  <div data-shocotte-slot="form-part-row" class="space-y-2">
    <label data-shocotte-bind="form.part.label" class="block text-sm">
      お名前
    </label>
  </div>
</form>`;
    const result = lintThemePartHtml({
      slug: 'demo',
      partId: 'page.form',
      html,
      fileName: 'page.form.html',
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'form_view.missing_part_field'),
      ),
      true,
    );
  });

  /** 空 form-view はフォールバック用として許可する */
  it('allows empty form-view slot without row template', () => {
    const html = `<!-- page.form.html -->
<div class="space-y-6">
  <div data-shocotte-slot="form-view"></div>
</div>`;
    const result = lintThemePartHtml({
      slug: 'demo',
      partId: 'page.form',
      html,
      fileName: 'page.form.html',
    });

    assert.equal(
      result.violations.some((line) => line.includes('form_view.')),
      false,
    );
  });
});
