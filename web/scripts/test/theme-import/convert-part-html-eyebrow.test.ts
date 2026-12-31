import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertFormPageHtml } from '../../theme-import/convert-form-page-html';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — eyebrow slots', () => {
  /** page.articles-hub の hub-eyebrow は空非表示 */
  it('converts hub-eyebrow with omitWhen', () => {
    const html = readThemeImportFixturePath('valid/page.articles-hub.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html,
    });

    assert.match(jsx, /\{eyebrow \?/);
    assert.match(jsx, /\{eyebrow}/);
    assert.match(jsx, /\{title}/);
  });

  /** page.article-list の page-eyebrow は空非表示 */
  it('converts page-eyebrow with omitWhen', () => {
    const html = readThemeImportFixturePath('valid/page.article-list.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });

    assert.match(jsx, /\{eyebrow \?/);
    assert.match(jsx, /\{eyebrow}/);
    assert.match(jsx, /\{title}/);
  });

  /** page.form の form-eyebrow は form.eyebrow 条件付き */
  it('converts form-eyebrow with omitWhen on form.eyebrow', () => {
    const html = readThemeImportFixturePath('valid/page.form.html');
    const converted = convertFormPageHtml({
      slug: 'e2e-import',
      html,
    });

    assert.match(converted.shellJsx, /\{form\.eyebrow \?/);
    assert.match(converted.shellJsx, /\{form\.eyebrow}/);
    assert.match(converted.shellJsx, /\{form\.title}/);
  });
});
