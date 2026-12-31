import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const cssPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../src/themes/_shared/frame/importedNavShell.css',
);

describe('theme-shared/importedNavShell.css', () => {
  const css = readFileSync(cssPath, 'utf8');

  /** Prettier が descendant をカンマ分割するとヘッダ全体が display:none になる */
  it('does not hide the whole imported header when hiding the nav scrollbar', () => {
    assert.equal(
      /header:has\(\[data-shocotte-nav-link]\)\s*,/.test(css),
      false,
      'header:has(...nav-link) must not be a comma-list sibling of another selector',
    );

    const collapsed = css.replace(/\s+/g, ' ');
    assert.equal(
      /header:has\(\[data-shocotte-nav-link]\) \{[^}]*display:\s*none/.test(
        collapsed,
      ),
      false,
      'header:has(...) must not set display: none on the header itself',
    );
  });

  /** プレビュー部品 HTML（slot=nav）でも同じ規則が効く */
  it('applies the same shell rules for preview slot=nav markup', () => {
    assert.match(css, /data-shocotte-slot=['"]nav['"]/);
    assert.match(
      css,
      /header:has\(\[data-shocotte-slot=['"]nav['"]]\)\s*>\s*:not\(nav\)/,
    );
  });
});
