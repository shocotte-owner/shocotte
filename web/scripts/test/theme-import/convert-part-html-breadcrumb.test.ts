import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';

describe('theme-import/convert-part-html — breadcrumb', () => {
  /** layout.shell の breadcrumb は SiteBreadcrumb + breadcrumbItems */
  it('converts breadcrumb to SiteBreadcrumb with breadcrumbItems', () => {
    const html = `
<div class="theme-demo flex min-h-screen flex-col">
  <header>
    <div data-shocotte-slot="header-extras" class="shrink-0"></div>
    <div data-shocotte-slot="user-menu" class="flex shrink-0 items-center">
      <span class="whitespace-nowrap">ログイン</span>
    </div>
  </header>
  <nav data-shocotte-slot="breadcrumb" class="px-4 pt-4 text-sm text-muted">
    <ol><li>…</li></ol>
  </nav>
  <main data-shocotte-slot="children"></main>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'layout.shell',
      html,
    });

    assert.match(jsx, /<SiteBreadcrumb items=\{breadcrumbItems}/);
    assert.match(jsx, /className="px-4 pt-4 text-sm text-muted"/);
  });
});
