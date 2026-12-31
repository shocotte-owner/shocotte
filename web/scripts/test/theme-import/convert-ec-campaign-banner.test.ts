import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { emitThemePackage } from '../../theme-import/emit-theme-package';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

const listHtml = `<div>
  <div data-shocotte-slot="campaign-banner" class="mb-8 border border-border"></div>
  <ul data-shocotte-slot="products" class="space-y-3">
    <li>
      <img data-shocotte-bind-src="product.primaryMediaUrl" class="h-16 w-16 object-contain" alt="" />
      <a data-shocotte-bind-href="product.slug" data-shocotte-bind="product.name">商品名</a>
    </li>
  </ul>
  <nav data-shocotte-slot="pagination"></nav>
</div>`;

describe('theme-import/convert-part-html — campaign banner', () => {
  /** 任意スロットは製品部品になり、空の枠は残さない */
  it('replaces the campaign banner slot with PublicEcCampaignBanner', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-list',
      html: listHtml,
    });

    assert.match(
      jsx,
      /<PublicEcCampaignBanner className="mb-8 border border-border" \/>/,
    );
    assert.doesNotMatch(jsx, /data-shocotte-slot="campaign-banner"/);
  });

  /** 一覧ページへバナー部品の import を出す */
  it('emits the campaign banner import on the product list page', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-ec-banner-'));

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
          'page.ec-product-list': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'page.ec-product-list',
            html: listHtml,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'banner',
        },
      });
      const source = readFileSync(
        join(outputRoot, 'e2e-import', 'pages', 'EcProductListPage.tsx'),
        'utf8',
      );
      assert.match(
        source,
        /import \{ PublicEcCampaignBanner } from '@\/components\/site\/PublicEcCampaignBanner';/,
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});
