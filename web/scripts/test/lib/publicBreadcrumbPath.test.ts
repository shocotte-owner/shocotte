import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  barePathForPublicBreadcrumb,
  parsePublicBreadcrumbRoute,
} from '@/lib/publicBreadcrumbPath';

describe('lib/publicBreadcrumbPath', () => {
  /** TOP・会員はパンくず対象外 */
  it('returns none for top and member paths', () => {
    assert.equal(parsePublicBreadcrumbRoute('/').kind, 'none');
    assert.equal(parsePublicBreadcrumbRoute('/member').kind, 'none');
    assert.equal(parsePublicBreadcrumbRoute('/member/login').kind, 'none');
  });

  /** 親一覧・記事詳細・フォーム・単一 slug を解釈する */
  it('parses articles list detail form and public slug', () => {
    assert.deepEqual(parsePublicBreadcrumbRoute('/articles'), {
      kind: 'articles_list',
    });
    assert.deepEqual(
      parsePublicBreadcrumbRoute('/articles/hello', '?from=/insights'),
      {
        kind: 'article_detail',
        slug: 'hello',
        from: '/insights',
      },
    );
    assert.deepEqual(parsePublicBreadcrumbRoute('/forms/contact'), {
      kind: 'form',
      slug: 'contact',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/about'), {
      kind: 'public_slug',
      slug: 'about',
    });
  });

  /** /shop・カート・商品詳細を解釈する */
  it('parses shop catalog cart and product detail', () => {
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop'), {
      kind: 'shop_list',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop/cart'), {
      kind: 'shop_cart',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop/checkout'), {
      kind: 'shop_checkout',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop/order-complete'), {
      kind: 'shop_order_complete',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop/shipping'), {
      kind: 'shop_shipping',
    });
    assert.deepEqual(parsePublicBreadcrumbRoute('/shop/products/demo'), {
      kind: 'shop_product',
      slug: 'demo',
    });
  });

  /** rewrite 後の /resolve は対象外（pathname ヘッダは rewrite 前） */
  it('returns none for internal resolve paths', () => {
    assert.equal(parsePublicBreadcrumbRoute('/resolve/about').kind, 'none');
  });

  /** locale 付き path をそのまま渡すと単一 slug にならない */
  it('does not treat a locale-prefixed path as a public slug', () => {
    assert.equal(parsePublicBreadcrumbRoute('/en/about').kind, 'none');
    assert.equal(parsePublicBreadcrumbRoute('/en/articles').kind, 'none');
  });
});

describe('barePathForPublicBreadcrumb', () => {
  const locales = ['ja', 'en'] as const;

  /** 非主言語プレフィックスを除いて解釈用 path にする */
  it('strips a visitor locale prefix when i18n is on', () => {
    assert.equal(
      barePathForPublicBreadcrumb('/en/about', locales, true),
      '/about',
    );
    assert.equal(
      barePathForPublicBreadcrumb('/en/articles', locales, true),
      '/articles',
    );
    assert.equal(
      barePathForPublicBreadcrumb('/en/articles/hello', locales, true),
      '/articles/hello',
    );
    assert.equal(barePathForPublicBreadcrumb('/en', locales, true), '/');
  });

  /** 無印はそのまま */
  it('keeps a bare path unchanged', () => {
    assert.equal(
      barePathForPublicBreadcrumb('/about', locales, true),
      '/about',
    );
  });

  /** i18n OFF ではプレフィックスを除かない */
  it('does not strip when i18n is off', () => {
    assert.equal(
      barePathForPublicBreadcrumb('/en/about', locales, false),
      '/en/about',
    );
  });

  /** 除いたあとなら固定ページ・一覧として解釈できる */
  it('lets parse see the bare route after strip', () => {
    assert.deepEqual(
      parsePublicBreadcrumbRoute(
        barePathForPublicBreadcrumb('/en/about', locales, true),
      ),
      { kind: 'public_slug', slug: 'about' },
    );
    assert.deepEqual(
      parsePublicBreadcrumbRoute(
        barePathForPublicBreadcrumb('/en/articles', locales, true),
      ),
      { kind: 'articles_list' },
    );
  });
});
