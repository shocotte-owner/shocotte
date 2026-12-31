import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';

describe('theme-import/convert-part-html — slot vs i18n-key', () => {
  /** preserve 葉 + i18n-key は ts() を優先し直書きにしない */
  it('prefers i18n-key over preserve on leaf slotted elements', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<!-- layout.shell.html -->
<div>
  <a data-shocotte-slot="site-name" href="/">Site</a>
  <main data-shocotte-slot="children"></main>
  <footer data-shocotte-slot="footer" data-shocotte-i18n-key="footer.note" class="text-sm">
    Preview note
  </footer>
</div>`,
    });

    assert.match(jsx, /\{ts\('footer\.note'\)}/);
    assert.doesNotMatch(jsx, /Preview note/);
    assert.doesNotMatch(jsx, /data-shocotte-i18n-key/);
  });

  /** 記事一覧 page-title は CMS {title}（dynamic-inner）。併記 i18n-key でも ts() にしない */
  it('keeps article-list page-title as CMS title even with i18n-key', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      skipLint: true,
      html: `<!-- page.article-list.html -->
<div>
  <h1
    data-shocotte-slot="page-title"
    data-shocotte-i18n-key="articleList.title"
    class="text-2xl font-bold"
  >
    お知らせ一覧
  </h1>
  <ul data-shocotte-slot="articles"></ul>
</div>`,
    });

    assert.match(jsx, /\{title}/);
    assert.doesNotMatch(jsx, /\{ts\('articleList\.title'\)}/);
    assert.doesNotMatch(jsx, /お知らせ一覧/);
  });

  /** hub-title も CMS {title} を優先する */
  it('keeps articles-hub hub-title as CMS title even with i18n-key', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      skipLint: true,
      html: `<!-- page.articles-hub.html -->
<div>
  <h1 data-shocotte-slot="hub-title" data-shocotte-i18n-key="hub.customTitle">
    Hub
  </h1>
  <div data-shocotte-slot="hub-articles"></div>
</div>`,
    });

    assert.match(jsx, /\{title}/);
    assert.doesNotMatch(jsx, /\{ts\('hub\.customTitle'\)}/);
    assert.doesNotMatch(jsx, />Hub</);
  });

  /** preserve で子要素があるときは構造保持（外側 i18n-key では ts 化しない） */
  it('preserves nested markup when preserve slot has element children', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<!-- layout.shell.html -->
<div>
  <a data-shocotte-slot="site-name" data-shocotte-i18n-key="brand.ignored" href="/" class="flex">
    <span class="logo">L</span>
    <span data-shocotte-bind="settings.siteName">Site</span>
  </a>
  <main data-shocotte-slot="children"></main>
  <footer data-shocotte-slot="footer"></footer>
</div>`,
    });

    assert.match(jsx, /className="logo"/);
    assert.match(jsx, /\{settings\.siteName/);
    assert.doesNotMatch(jsx, /\{ts\('brand\.ignored'\)}/);
  });
});
