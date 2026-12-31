/**
 * topSections マージ後も相対 media src を維持する（Media URL 化は Core）
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { getThemePartById } from '../../theme-import/catalog';
import { THEME_IMPORT_TOP_SECTIONS_PREFIX } from '../../theme-import/cli-meta';
import { buildThemeImportTopSectionsLine } from '../../theme-import/import-theme-top-sections-cli';

describe('theme-import/import-theme-top-sections-cli — media paths', () => {
  /** manifest topSections の相対 media は SHOCOTTE_TOP_SECTIONS でも相対のまま */
  it('keeps relative theme media in merged topSections bodyHtml', () => {
    const inputDir = mkdtempSync(
      join(tmpdir(), 'shocotte-top-sections-media-'),
    );

    try {
      const pageHomeFile = getThemePartById('page.home').inputFileName;
      writeFileSync(
        join(inputDir, pageHomeFile),
        `<div>
  <div data-shocotte-top-section="html">
    <div data-shocotte-slot="top-html-body"><section><img src="media/hero.png" alt=""></section></div>
  </div>
</div>`,
        'utf8',
      );
      writeFileSync(
        join(inputDir, 'theme.import.meta.json'),
        JSON.stringify({
          slug: 'folio',
          name: 'Folio',
          media: ['media/hero.png'],
          topSections: {
            html: [
              {
                bodyHtml: {
                  ja: '<section><img src="media/hero.png" alt="ja"></section>',
                  en: '<section><img src="media/hero.png" alt="en"></section>',
                },
              },
            ],
          },
        }),
        'utf8',
      );

      const line = buildThemeImportTopSectionsLine(inputDir);
      const json = line.slice(THEME_IMPORT_TOP_SECTIONS_PREFIX.length);
      const sections = JSON.parse(json) as Array<{
        type: string;
        bodyHtml?: Record<string, string>;
      }>;

      const htmlRow = sections.find((section) => section.type === 'html');
      assert.match(htmlRow?.bodyHtml?.ja ?? '', /src="media\/hero\.png"/);
      assert.match(htmlRow?.bodyHtml?.en ?? '', /src="media\/hero\.png"/);
      assert.doesNotMatch(
        htmlRow?.bodyHtml?.ja ?? '',
        /src="\/themes\/folio\/media\//,
      );
    } finally {
      rmSync(inputDir, { recursive: true, force: true });
    }
  });
});
