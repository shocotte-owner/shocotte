import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { emitThemePackage } from '../../theme-import/emit-theme-package';
import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import {
  buildConvertedPartsFromFixtureDir,
  readThemeImportFixturePath,
} from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — ec pages', () => {
  /** 商品一覧は products.data.map・主画像 bind-src・product bind を残す */
  it('converts products list-map to products.data.map with product binds', () => {
    const html = readThemeImportFixturePath('valid/page.ec-product-list.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-list',
      html,
    });

    assert.match(jsx, /className="e2e-import-ec-product-list/);
    assert.match(jsx, /products\.data\.map\(\(product\)/);
    assert.match(jsx, /key=\{product\.id}/);
    assert.match(jsx, /\{product\.name}/);
    assert.match(jsx, /PublicEcPriceStack/);
    assert.match(jsx, /product\.mediaUrls\[0]/);
    assert.match(jsx, /object-contain/);
    assert.match(jsx, /alt=\{product\.name \|\| product\.slug}/);
    assert.match(jsx, /PublicPagination/);
    assert.match(jsx, /paginator=\{products}/);
    assert.doesNotMatch(jsx, /paginator=\{articles}/);
    assert.doesNotMatch(jsx, /articles\.data\.map/);
    assert.doesNotMatch(jsx, /object-cover/);
  });

  /** 商品詳細はタイトル・価格・カート追加を差し込む */
  it('keeps chrome and inserts product detail slots', () => {
    const html = readThemeImportFixturePath(
      'valid/page.ec-product-detail.html',
    );
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-detail',
      html,
    });

    assert.match(jsx, /className="e2e-import-ec-product-detail/);
    assert.match(jsx, /\{product\.name}/);
    assert.match(jsx, /PublicEcPriceStack/);
    assert.match(jsx, /EcAddToCartClient/);
    assert.match(jsx, /\(product\.mediaUrls \?\? \[]\)\.map/);
    assert.match(jsx, /src=\{mediaUrl}/);
    assert.match(jsx, /alt=\{product\.name \|\| product\.slug}/);
    assert.match(jsx, /object-contain/);
  });

  /** product-media は mediaUrls を map し、object-cover を contain に直す */
  it('wires product-media img to product.mediaUrls map with object-contain', () => {
    const html = `<div class="e2e-import-ec-product-detail">
  <h1 data-shocotte-slot="product-title">商品名</h1>
  <p data-shocotte-slot="product-price">¥1,000</p>
  <img data-shocotte-slot="product-media" class="max-h-80 w-full object-cover" alt="" />
  <div data-shocotte-slot="add-to-cart"></div>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-detail',
      html,
    });

    assert.match(
      jsx,
      /\(product\.mediaUrls \?\? \[]\)\.map\(\(mediaUrl, mediaIndex\)/,
    );
    assert.match(jsx, /src=\{mediaUrl}/);
    assert.match(jsx, /alt=\{product\.name \|\| product\.slug}/);
    assert.match(jsx, /object-contain/);
    assert.doesNotMatch(jsx, /object-cover/);
    assert.doesNotMatch(jsx, /product\.mediaUrl[^s]/);
  });

  /** 一覧に主画像 bind-src が無いと lint 拒否 */
  it('rejects products list-map without primary media bind-src', () => {
    const html = `<div>
  <ul data-shocotte-slot="products" class="space-y-3">
    <li class="border-b border-border pb-3">
      <a
        data-shocotte-bind-href="product.slug"
        data-shocotte-bind="product.name"
        class="text-lg text-accent hover:underline"
      >商品名</a>
    </li>
  </ul>
  <nav data-shocotte-slot="pagination"></nav>
</div>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'list_map.missing_bind_src'),
      ),
      result.violations.join('\n'),
    );
  });

  /** カートは見出しを残し EcCartPage hideChrome を差し込む */
  it('keeps chrome and inserts EcCartPage hideChrome into empty ec-cart-view', () => {
    const html = readThemeImportFixturePath('valid/page.ec-cart.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-cart',
      html,
    });

    assert.match(jsx, /className="e2e-import-ec-cart/);
    assert.match(jsx, /t\('ui\.ec\.cartTitle'\)/);
    assert.doesNotMatch(jsx, /カタログへ戻る/);
    assert.match(jsx, /<EcCartPage cart=\{cart} hideChrome \/>/);
  });
});

describe('theme-import/lint-part-html — ec pages (convert path)', () => {
  /** view を <form> で包むと lint 拒否（convert 前） */
  it('rejects form wrapper around ec-cart-view', () => {
    const html = `<form class="mt-12">
  <div data-shocotte-slot="ec-cart-view"></div>
</form>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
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
});

describe('theme-import/emit-theme-package — ec pages optional', () => {
  /** カート部品だけでも ecPages.cart を書き、他キーは省略する */
  it('emits only provided ec page keys', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-ec-emit-'));

    try {
      const layoutHtml = readThemeImportFixturePath('valid/layout.shell.html');
      const cartHtml = readThemeImportFixturePath('valid/page.ec-cart.html');
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: {
          'layout.shell': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'layout.shell',
            html: layoutHtml,
          }),
          'page.ec-cart': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'page.ec-cart',
            html: cartHtml,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'ec optional',
        },
      });

      const themeDir = join(outputRoot, 'e2e-import');
      const indexSource = readFileSync(join(themeDir, 'index.ts'), 'utf8');
      assert.match(indexSource, /ecPages: \{/);
      assert.match(indexSource, /cart: E2eImportEcCartPage/);
      assert.doesNotMatch(indexSource, /productList:/);
      assert.doesNotMatch(indexSource, /checkout:/);
      assert.ok(existsSync(join(themeDir, 'pages/EcCartPage.tsx')));
      assert.match(
        readFileSync(join(themeDir, 'pages/EcCartPage.tsx'), 'utf8'),
        /EcCartPage cart=\{cart} hideChrome/,
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  /** EC 部品が無いときは ecPages を出さない */
  it('omits ecPages when no ec parts are provided', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-ec-omit-'));

    try {
      const layoutHtml = readThemeImportFixturePath('valid/layout.shell.html');
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: {
          'layout.shell': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'layout.shell',
            html: layoutHtml,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'no ec',
        },
      });

      const indexSource = readFileSync(
        join(outputRoot, 'e2e-import', 'index.ts'),
        'utf8',
      );
      assert.doesNotMatch(indexSource, /ecPages/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('theme-import/emit-theme-package — ec unused props', () => {
  /** valid フィクスチャの EC HTML は未使用 backHref / publicI18n.locale を出さない */
  it('emits all ec pages from the valid fixture directory', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-ec-valid-'));

    try {
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          'e2e-import',
          'valid',
        ),
        meta: {
          name: 'E2E Import',
          description: 'valid ec',
        },
      });

      const themeDir = join(outputRoot, 'e2e-import');
      const indexSource = readFileSync(join(themeDir, 'index.ts'), 'utf8');
      assert.ok(existsSync(join(themeDir, 'pages/EcProductListPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/EcCartPage.tsx')));
      assert.match(indexSource, /productList: E2eImportEcProductListPage/);
      assert.match(indexSource, /cart: E2eImportEcCartPage/);
      assert.match(indexSource, /orderDetail: E2eImportEcOrderDetailPage/);
      assert.match(
        readFileSync(join(themeDir, 'pages/EcProductListPage.tsx'), 'utf8'),
        /products\.data\.map/,
      );
      const productDetail = readFileSync(
        join(themeDir, 'pages/EcProductDetailPage.tsx'),
        'utf8',
      );
      assert.match(productDetail, /EcProductDetailPage\(\{\s*product,\s*}/);
      assert.doesNotMatch(productDetail, /backHref/);
      const orderComplete = readFileSync(
        join(themeDir, 'pages/EcOrderCompletePage.tsx'),
        'utf8',
      );
      assert.match(orderComplete, /locale=\{locale}/);
      assert.doesNotMatch(orderComplete, /locale=\{publicI18n\.locale}/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});
