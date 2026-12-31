/**
 * EC 部品 lint（view の form ラッパー拒否）
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint — EC view form wrapper', () => {
  /** view を <form> で包むと拒否する */
  it('rejects form wrapper around ec-cart-view', () => {
    const html = `<div class="mx-auto">
  <h1>カート</h1>
  <form data-shocotte-slot="ec-cart-view"></form>
</div>`;
    const result = lintThemePartHtml({
      slug: 'my-corp',
      partId: 'page.ec-cart',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'ec.view_form_wrapper'),
      ),
      result.violations.join('\n'),
    );
  });

  /** <div> ラッパーは通る */
  it('allows div wrapper around ec-cart-view', () => {
    const html = `<div class="mx-auto">
  <h1>カート</h1>
  <div data-shocotte-slot="ec-cart-view"></div>
</div>`;
    const result = lintThemePartHtml({
      slug: 'my-corp',
      partId: 'page.ec-cart',
      html,
    });
    assert.equal(
      result.violations.filter((v) =>
        themeImportViolationHasCode(v, 'ec.view_form_wrapper'),
      ).length,
      0,
    );
  });
});
