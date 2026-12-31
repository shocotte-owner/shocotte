import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPartSampleHtml } from '../../theme-import/brief-samples';
import {
  EC_THEME_PART_IDS,
  isEcViewThemePartId,
} from '../../theme-import/catalog-ec-parts';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { lintEcViewChromeI18nInHtml } from '../../theme-import/lint-part-html-ec-chrome-i18n';
import { discoverThemeImportRequiredLocales } from '../../theme-import/theme-import-locales';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html-ec-chrome-i18n', () => {
  /** 製品辞書と違う見出し直書きを拒否する */
  it('rejects paraphrased order complete heading', () => {
    const violations = lintEcViewChromeI18nInHtml({
      partId: 'page.ec-order-complete',
      fileName: 'page.ec-order-complete.html',
      html: `<div>
  <h1>ご注文完了</h1>
  <div data-shocotte-slot="ec-order-complete-view"></div>
</div>`,
    });

    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'i18n.ec_view_chrome_needs_product_ui',
        ),
      ),
    );
  });

  /** 製品の主言語と i18n-key は許可し、view 内の文言は見ない */
  it('allows product ja text and ignores text inside the view slot', () => {
    const violations = lintEcViewChromeI18nInHtml({
      partId: 'page.ec-order-complete',
      fileName: 'page.ec-order-complete.html',
      html: `<div>
  <h1>ご注文ありがとうございます</h1>
  <p data-shocotte-i18n-key="order.eyebrow">Complete</p>
  <div data-shocotte-slot="ec-order-complete-view">注文番号</div>
</div>`,
    });

    assert.deepEqual(violations, []);
  });

  /** i18n-key は製品同梱 locale が欠けたら拒否する */
  it('rejects an i18n-key that omits a required locale', () => {
    const required = discoverThemeImportRequiredLocales();
    const present = required[0] ?? 'ja';
    const missing = required.find((locale) => locale !== present);
    assert.notEqual(missing, undefined);

    const violations = lintEcViewChromeI18nInHtml({
      partId: 'page.ec-cart',
      fileName: 'page.ec-cart.html',
      html: `<div>
  <p data-shocotte-i18n-key="cart.eyebrow">Cart</p>
  <h1>カート</h1>
  <div data-shocotte-slot="ec-cart-view"></div>
</div>`,
      manifestStrings: {
        'cart.eyebrow': { [present]: 'カート' },
      },
    });

    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.ec_view_chrome_missing_locale'),
      ),
    );
  });

  /** ブリーフサンプルは言い換え直書きを含まない */
  it('accepts brief samples for every ec view part', () => {
    for (const partId of EC_THEME_PART_IDS) {
      if (!isEcViewThemePartId(partId)) {
        continue;
      }

      const result = lintThemePartHtml({
        slug: 'sample',
        partId,
        html: buildPartSampleHtml('sample', partId),
      });
      assert.deepEqual(result.violations, [], partId);
    }
  });

  /** 製品の主言語は t() になり、言い換えは残る前に lint で落ちる */
  it('converts product ja heading to t and rejects a paraphrase before convert', () => {
    const jsx = convertThemePartHtml({
      slug: 'sample',
      partId: 'page.ec-order-complete',
      skipLint: true,
      html: `<div>
  <h1>ご注文ありがとうございます</h1>
  <div data-shocotte-slot="ec-order-complete-view"></div>
</div>`,
    });
    assert.match(jsx, /\{t\('ui\.ec\.orderCompleteTitle'\)}/);
    assert.doesNotMatch(jsx, /ご注文ありがとうございます/);

    const rejected = lintThemePartHtml({
      slug: 'sample',
      partId: 'page.ec-order-complete',
      html: `<div>
  <h1>ご注文完了</h1>
  <div data-shocotte-slot="ec-order-complete-view"></div>
</div>`,
    });
    assert.ok(
      rejected.violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'i18n.ec_view_chrome_needs_product_ui',
        ),
      ),
    );
  });
});
