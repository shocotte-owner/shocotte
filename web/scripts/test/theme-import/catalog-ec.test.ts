/**
 * EC 部品カタログ契約
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  getThemePartByInputFileName,
  isKnownSlotForPart,
  listSlotIdsForPart,
  THEME_PART_CATALOG,
} from '../../theme-import/catalog';
import { ecPageExportNameFromSlug } from '../../theme-import/catalog-ec-parts';

describe('theme-import/catalog — EC parts', () => {
  /** EC 7 部品がカタログ末尾にある */
  it('appends seven ec parts after member parts', () => {
    const ids = THEME_PART_CATALOG.map((part) => part.id);
    assert.deepEqual(ids.slice(-7), [
      'page.ec-product-list',
      'page.ec-product-detail',
      'page.ec-cart',
      'page.ec-checkout',
      'page.ec-order-complete',
      'page.ec-order-history',
      'page.ec-order-detail',
    ]);
  });

  /** 入力ファイル名から EC 部品を解決する */
  it('maps ec input file names to parts', () => {
    assert.equal(
      getThemePartByInputFileName('page.ec-cart.html')?.id,
      'page.ec-cart',
    );
    assert.equal(
      getThemePartByInputFileName('page.ec-product-list.html')?.id,
      'page.ec-product-list',
    );
    assert.equal(
      getThemePartByInputFileName('page.ec-unknown.html'),
      undefined,
    );
  });

  /** EC スロット契約 */
  it('lists ec slots and rejects foreign slots', () => {
    assert.deepEqual(listSlotIdsForPart('page.ec-cart'), ['ec-cart-view']);
    assert.deepEqual(listSlotIdsForPart('page.ec-product-list'), [
      'page-eyebrow',
      'page-title',
      'page-intro',
      'campaign-banner',
      'products',
      'pagination',
    ]);
    assert.equal(isKnownSlotForPart('page.ec-cart', 'ec-cart-view'), true);
    assert.equal(isKnownSlotForPart('page.ec-cart', 'form-view'), false);
    assert.equal(isKnownSlotForPart('page.ec-product-list', 'products'), true);
  });

  /** slug から EC ページ export 名を導出する */
  it('derives ec page export names from slug', () => {
    assert.equal(
      ecPageExportNameFromSlug('my-corp', 'page.ec-cart'),
      'MyCorpEcCartPage',
    );
  });

  /** 注文系 view 展開は props.locale を渡す（publicI18n.locale だと emit の locale が未使用になる） */
  it('passes locale prop into order view expansions', () => {
    for (const partId of [
      'page.ec-order-complete',
      'page.ec-order-history',
      'page.ec-order-detail',
    ] as const) {
      const viewSlot = THEME_PART_CATALOG.find((part) => part.id === partId)
        ?.slots[0];
      assert.ok(viewSlot?.jsxExpression?.includes('locale={locale}'), partId);
      assert.ok(
        !viewSlot?.jsxExpression?.includes('locale={publicI18n.locale}'),
        partId,
      );
    }
  });

  /** view 差し込みは hideChrome（会員 hideTitle と同型。製品枠と二重にしない） */
  it('expands ec view slots with hideChrome', () => {
    for (const partId of [
      'page.ec-cart',
      'page.ec-checkout',
      'page.ec-order-complete',
      'page.ec-order-history',
      'page.ec-order-detail',
    ] as const) {
      const viewSlot = THEME_PART_CATALOG.find((part) => part.id === partId)
        ?.slots[0];
      assert.ok(
        viewSlot?.jsxExpression?.includes('hideChrome'),
        `${partId} must pass hideChrome`,
      );
    }
  });
});
