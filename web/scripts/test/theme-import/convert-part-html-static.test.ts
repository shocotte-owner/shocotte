import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — page.static', () => {
  /** page.static は static-title と bodyHtml 参照を展開する */
  it('converts page.static with expression slots', () => {
    const html = readThemeImportFixturePath('valid/page.static.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.static',
      html,
    });

    assert.ok(jsx.includes('e2e-import-static-page'));
    assert.ok(jsx.includes('{page.title}'));
    assert.ok(jsx.includes('bodyHtml'));
    assert.ok(jsx.includes('dangerouslySetInnerHTML'));
  });

  /** page.static の任意パーツは chrome 条件付きで空非表示になる */
  it('converts page.static optional chrome slots with omitWhen', () => {
    const html = readThemeImportFixturePath('valid/page.static.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.static',
      html,
    });

    assert.match(jsx, /\{chrome\.eyebrow \?/);
    assert.match(jsx, /\{chrome\.lead \?/);
    assert.match(jsx, /\{chrome\.heroMediaUrl \?/);
    assert.match(jsx, /src=\{chrome\.heroMediaUrl}/);
    assert.match(jsx, /\{chrome\.ctaLabel && chrome\.ctaHref \?/);
    assert.match(jsx, /href=\{chrome\.ctaHref}/);
    assert.match(jsx, /\{chrome\.ctaLabel}/);
    assert.doesNotMatch(jsx, /href="\/contact"/);
  });
});
