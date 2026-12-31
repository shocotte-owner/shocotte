import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/lint-part-html-list-map', () => {
  /** 空 list-map コンテナは error */
  it('rejects empty list-map articles slot', () => {
    const html = readThemeImportFixturePath(
      'invalid/empty-list-map.page.article-list.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'list_map.empty_template'),
      ),
      result.violations.join('\n'),
    );
  });

  /** li テンプレがあっても bind 不足は error */
  it('rejects list-map template without required data-shocotte-bind markers', () => {
    const html = readThemeImportFixturePath(
      'invalid/missing-bind-list-map.page.article-list.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'list_map.missing_bind'),
      ),
      result.violations.join('\n'),
    );
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'list_map.missing_bind_href'),
      ),
      result.violations.join('\n'),
    );
  });

  /** 空 nav list-map は error */
  it('rejects empty list-map nav slot', () => {
    const html = `<!-- layout.shell.html -->
<div class="theme-e2e-import flex min-h-screen flex-col">
  <header>
    <nav data-shocotte-slot="nav" class="flex gap-4"></nav>
  </header>
  <main data-shocotte-slot="children"></main>
</div>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'list_map.empty_template'),
      ),
      result.violations.join('\n'),
    );
  });
});
