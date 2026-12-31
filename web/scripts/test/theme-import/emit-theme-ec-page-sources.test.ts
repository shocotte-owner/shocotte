/**
 * EC ページ emit（未使用 props を出さない契約）
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getThemePartById } from '../../theme-import/catalog';
import { buildEcPageSource } from '../../theme-import/emit-theme-ec-page-sources';

describe('theme-import/emit-theme-ec-page-sources — unused props', () => {
  /** 商品詳細 JSX に backHref が無いとき destructure しない（TS6133 防止） */
  it('omits unused backHref on ec product detail when not in jsx', () => {
    const src = buildEcPageSource(
      'atelier',
      'page.ec-product-detail',
      '<h1>{product.name}</h1><p>{priceLabel}</p><EcAddToCartClient productId={product.id} maxQuantity={product.stockQuantity} />',
    );
    assert.match(src, /\{ product }/);
    assert.doesNotMatch(src, /backHref/);
    assert.match(src, /fetchPublicEcCurrencyFormat/);
    assert.match(
      src,
      /formatPublicEcPrice\(product\.price, publicI18n\.locale, ecCurrency\)/,
    );
  });

  /** 商品詳細 JSX が backHref を使うときだけ destructure する */
  it('destructures backHref on ec product detail when used', () => {
    const src = buildEcPageSource(
      'atelier',
      'page.ec-product-detail',
      '<Link href={backHref}>catalog</Link><h1>{product.name}</h1>',
    );
    assert.match(src, /\{ product, backHref }/);
  });

  /** 注文系 view は props.locale を渡す展開と整合する destructure を出す */
  it('emits locale in ec order view destructure matching catalog expansion', () => {
    const completeSlot = getThemePartById('page.ec-order-complete').slots.find(
      (slot) => slot.id === 'ec-order-complete-view',
    );
    assert.ok(completeSlot?.jsxExpression?.includes('locale={locale}'));
    assert.ok(
      !completeSlot?.jsxExpression?.includes('locale={publicI18n.locale}'),
    );

    const src = buildEcPageSource(
      'atelier',
      'page.ec-order-complete',
      completeSlot?.jsxExpression ?? '',
    );
    assert.match(
      src,
      /\{ order, locale, t, publicI18n, memberLoggedIn, showGuestRegister }/,
    );
    assert.match(src, /locale=\{locale}/);
    assert.doesNotMatch(src, /locale=\{publicI18n\.locale}/);
  });
});

describe('theme-import/emit-theme-ec-page-sources — props vs fetch', () => {
  /** 注文詳細: props の publicI18n を使い、fetch で再宣言しない */
  it('does not redeclare publicI18n when order detail props already provide it', () => {
    const detailSlot = getThemePartById('page.ec-order-detail').slots[0];
    const jsx = `<div>
  <a href={publicHref('/shop/orders', publicI18n)}>back</a>
  ${detailSlot?.jsxExpression ?? ''}
</div>`;
    const src = buildEcPageSource('atelier', 'page.ec-order-detail', jsx);

    assert.match(src, /\{ order, locale, t, publicI18n }/);
    assert.match(src, /import \{ publicHref } from '@\/lib\/publicHref'/);
    assert.doesNotMatch(src, /fetchPublicI18n/);
    assert.doesNotMatch(src, /const publicI18n =/);
    assert.doesNotMatch(src, /async function/);
  });

  /** カート: props に publicI18n が無いので fetch する。publicHref import も出す */
  it('fetches publicI18n on cart when chrome uses publicHref', () => {
    const cartSlot = getThemePartById('page.ec-cart').slots[0];
    const jsx = `<div>
  <a href={publicHref('/shop', publicI18n)}>catalog</a>
  ${cartSlot?.jsxExpression ?? ''}
</div>`;
    const src = buildEcPageSource('atelier', 'page.ec-cart', jsx);

    assert.match(src, /\{ cart }/);
    assert.match(src, /import \{ publicHref } from '@\/lib\/publicHref'/);
    assert.match(src, /const publicI18n = await fetchPublicI18n/);
    assert.match(src, /async function/);
  });

  /** 注文履歴: props の t があるとき createServerPublicTranslate で再宣言しない */
  it('does not redeclare t when order history props already provide it', () => {
    const historySlot = getThemePartById('page.ec-order-history').slots[0];
    const jsx = `<div>
  <p>{t('ui.ec.orderHistoryTitle')}</p>
  ${historySlot?.jsxExpression ?? ''}
</div>`;
    const src = buildEcPageSource('atelier', 'page.ec-order-history', jsx);

    assert.match(src, /\{ orders, locale, t, publicI18n }/);
    assert.doesNotMatch(src, /createServerPublicTranslate/);
    assert.doesNotMatch(src, /const t =/);
    assert.doesNotMatch(src, /fetchPublicI18n/);
  });
});
