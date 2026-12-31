import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  THEME_IMPORT_EC_VIEW_CHROME_TO_PUBLIC_KEY,
  THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS,
  THEME_IMPORT_PRODUCT_UI_STRING_HINTS,
  THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY,
  themeImportProductUiJsxExpression,
} from '../../theme-import/theme-import-product-ui';

describe('theme-import/theme-import-product-ui', () => {
  /** ja 辞書から主言語ヒントを導出する */
  it('derives ja hints and lookup map from public keys only', () => {
    assert.equal(THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS.length, 6);
    assert.equal(THEME_IMPORT_PRODUCT_UI_STRING_HINTS.length, 7);
    assert.equal(
      THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[
        THEME_IMPORT_PRODUCT_UI_STRING_HINTS[0] ?? ''
      ],
      'ui.articles.listTitle',
    );
  });

  /** 製品共有文言は t() 式へ写す */
  it('maps ja list title text to ui.articles.listTitle', () => {
    const jaText = THEME_IMPORT_PRODUCT_UI_STRING_HINTS.find(
      (hint) =>
        THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[hint] === 'ui.articles.listTitle',
    );
    assert.notEqual(jaText, undefined);
    assert.equal(
      themeImportProductUiJsxExpression(jaText ?? ''),
      "{t('ui.articles.listTitle')}",
    );
  });

  /** 続きを読むは ui.articles.readMore へ写す */
  it('maps ja read more text to ui.articles.readMore', () => {
    const jaText = THEME_IMPORT_PRODUCT_UI_STRING_HINTS.find(
      (hint) =>
        THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[hint] === 'ui.articles.readMore',
    );
    assert.notEqual(jaText, undefined);
    assert.equal(
      themeImportProductUiJsxExpression(jaText ?? ''),
      "{t('ui.articles.readMore')}",
    );
  });

  /** EC view の見出しは製品 t() へ写す */
  it('maps ja checkout title text to ui.ec.checkoutTitle', () => {
    const jaText = Object.entries(
      THEME_IMPORT_EC_VIEW_CHROME_TO_PUBLIC_KEY,
    ).find(([, key]) => key === 'ui.ec.checkoutTitle')?.[0];
    assert.notEqual(jaText, undefined);
    assert.equal(
      themeImportProductUiJsxExpression(jaText ?? ''),
      "{t('ui.ec.checkoutTitle')}",
    );
    assert.equal(themeImportProductUiJsxExpression('チェックアウト'), null);
  });
});
