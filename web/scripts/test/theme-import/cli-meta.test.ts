import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  THEME_IMPORT_TOP_SECTIONS_PREFIX,
  THEME_IMPORT_WARNING_PREFIX,
  themeImportTopSectionsLine,
  themeImportWarningLine,
} from '../../theme-import/cli-meta';
import { buildThemeImportTopSectionsLine } from '../../theme-import/import-theme-top-sections-cli';

describe('theme-import/cli-meta', () => {
  /** PHP と同じプレフィックスで JSON を 1 行にする */
  it('prefixes extracted sections with SHOCOTTE_TOP_SECTIONS', () => {
    const line = themeImportTopSectionsLine([
      {
        id: 'imported-html-1',
        type: 'html',
        bodyHtml: { ja: '<section>x</section>' },
      },
    ]);

    assert.equal(line.startsWith(THEME_IMPORT_TOP_SECTIONS_PREFIX), true);
    assert.equal(line.startsWith('SHOCOTTE_TOP_SECTIONS:'), true);
    assert.match(line, /"type":"html"/);
    assert.doesNotMatch(line, /"type":"hero"/);
  });

  /** 警告は SHOCOTTE_WARNING と JSON */
  it('prefixes warnings with SHOCOTTE_WARNING', () => {
    const line = themeImportWarningLine({
      code: 'font.not_in_google_fonts',
      family: 'Not A Real Font',
    });

    assert.equal(line.startsWith(THEME_IMPORT_WARNING_PREFIX), true);
    assert.match(line, /"code":"font.not_in_google_fonts"/);
    assert.doesNotMatch(line, /SHOCOTTE_VIOLATION/);
  });
});

describe('theme-import/import-theme-top-sections-cli', () => {
  /** page.home が無ければ空配列 */
  it('emits an empty list when page.home is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-top-sections-cli-'));
    try {
      assert.equal(
        buildThemeImportTopSectionsLine(dir),
        `${THEME_IMPORT_TOP_SECTIONS_PREFIX}[]`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** 直下 section をマージせず、https href は触らない */
  it('splits direct sections and leaves https hrefs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-top-sections-cli-'));
    try {
      writeFileSync(
        join(dir, 'page.home.html'),
        `<div data-shocotte-top-section="html">
  <div data-shocotte-slot="top-html-body">
    <section class="one"><a href="about.html">社</a></section>
    <section class="two"><a href="https://example.com/x.html">外</a></section>
  </div>
</div>
<section data-shocotte-top-section="articles">
  <div data-shocotte-slot="articles">list</div>
</section>`,
      );
      const line = buildThemeImportTopSectionsLine(dir);
      assert.equal(line.startsWith(THEME_IMPORT_TOP_SECTIONS_PREFIX), true);
      const sections = JSON.parse(
        line.slice(THEME_IMPORT_TOP_SECTIONS_PREFIX.length),
      ) as unknown[];
      assert.equal(sections.length, 3);
      assert.match(line, /\/about/);
      assert.match(line, /https:\/\/example.com\/x.html/);
      assert.doesNotMatch(line, /"type":"hero"/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
