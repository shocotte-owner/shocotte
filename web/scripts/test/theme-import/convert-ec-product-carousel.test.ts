import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { emitThemePackage } from '../../theme-import/emit-theme-package';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — product carousel', () => {
  /** carousel 指定は製品のカルーセル部品になり、横並びの map にはしない */
  it('wires carousel product-media to PublicEcProductCarousel', () => {
    const html = `<div class="e2e-import-ec-product-detail">
  <h1 data-shocotte-slot="product-title">商品名</h1>
  <p data-shocotte-slot="product-price">¥1,000</p>
  <img data-shocotte-slot="product-media" data-shocotte-product-media="carousel" class="max-h-80 w-full object-cover" alt="" />
  <div data-shocotte-slot="add-to-cart"></div>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.ec-product-detail',
      html,
    });

    assert.match(jsx, /PublicEcProductCarousel/);
    assert.match(jsx, /urls=\{product\.mediaUrls \?\? \[]}/);
    assert.match(jsx, /alt=\{product\.name \|\| product\.slug}/);
    assert.match(jsx, /object-contain/);
    assert.doesNotMatch(jsx, /\.map\(\(mediaUrl/);
    assert.doesNotMatch(jsx, /data-shocotte-product-media/);
    assert.doesNotMatch(jsx, /object-cover/);
  });

  /** カルーセル部品の import を商品詳細へ出す */
  it('emits PublicEcProductCarousel import on product detail page', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-ec-carousel-'));
    const html = `<div>
  <h1 data-shocotte-slot="product-title">商品名</h1>
  <p data-shocotte-slot="product-price">¥1,000</p>
  <img data-shocotte-slot="product-media" data-shocotte-product-media="carousel" class="h-full max-h-[32rem] w-full object-contain" alt="" />
  <div data-shocotte-slot="add-to-cart"></div>
</div>`;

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
          'page.ec-product-detail': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'page.ec-product-detail',
            html,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'carousel',
        },
      });
      const source = readFileSync(
        join(outputRoot, 'e2e-import', 'pages', 'EcProductDetailPage.tsx'),
        'utf8',
      );
      assert.match(
        source,
        /import \{ PublicEcProductCarousel } from '@\/components\/site\/PublicEcProductCarousel';/,
      );
      assert.match(source, /<PublicEcProductCarousel/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});
