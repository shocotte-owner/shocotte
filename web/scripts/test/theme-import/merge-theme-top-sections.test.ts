import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ExtractedThemeTopSection } from '../../theme-import/extract-theme-top-sections';
import { mergeThemeTopSectionsWithManifest } from '../../theme-import/merge-theme-top-sections';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/merge-theme-top-sections — locale maps', () => {
  /** manifest の locale マップで html 行 bodyHtml を差し替える */
  it('replaces html row bodyHtml with manifest locale maps', () => {
    const extracted: ExtractedThemeTopSection[] = [
      {
        id: 'imported-html-1',
        type: 'html',
        bodyHtml: { ja: '<section>from html</section>' },
      },
      { id: 'imported-articles-1', type: 'articles', limit: 20 },
    ];

    const merged = mergeThemeTopSectionsWithManifest(extracted, {
      html: [
        {
          bodyHtml: {
            ja: '<section>ja</section>',
            en: '<section>en</section>',
          },
        },
      ],
    });

    assert.equal(merged.violations.length, 0);
    assert.deepEqual(merged.sections[0], {
      id: 'imported-html-1',
      type: 'html',
      bodyHtml: {
        ja: '<section>ja</section>',
        en: '<section>en</section>',
      },
    });
    assert.equal(merged.sections[1]?.type, 'articles');
  });

  /** html 行数不一致は拒否する */
  it('rejects manifest html row count mismatch', () => {
    const extracted: ExtractedThemeTopSection[] = [
      {
        id: 'imported-html-1',
        type: 'html',
        bodyHtml: { ja: '<section>a</section>' },
      },
      {
        id: 'imported-html-2',
        type: 'html',
        bodyHtml: { ja: '<section>b</section>' },
      },
    ];

    const merged = mergeThemeTopSectionsWithManifest(extracted, {
      html: [
        {
          bodyHtml: {
            ja: '<section>ja</section>',
            en: '<section>en</section>',
          },
        },
      ],
    });

    assert.ok(
      merged.violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'i18n.top_sections_html_count_mismatch',
        ),
      ),
    );
  });
});

describe('theme-import/merge-theme-top-sections — media paths', () => {
  /** manifest の相対 media src をマージ後も相対のまま残す（Media URL 化は Core） */
  it('keeps relative theme media src in merged manifest bodyHtml', () => {
    const extracted: ExtractedThemeTopSection[] = [
      {
        id: 'imported-html-1',
        type: 'html',
        bodyHtml: {
          ja: '<section><img src="media/hero.png" alt=""></section>',
        },
      },
    ];

    const merged = mergeThemeTopSectionsWithManifest(extracted, {
      html: [
        {
          bodyHtml: {
            ja: '<section><img src="media/hero.png" alt="ja"></section>',
            en: '<section><img src="./media/hero.png" alt="en"></section>',
          },
        },
      ],
    });

    assert.equal(merged.violations.length, 0);
    const htmlRow = merged.sections[0];
    assert.equal(htmlRow?.type, 'html');
    if (htmlRow?.type !== 'html') {
      return;
    }

    assert.match(htmlRow.bodyHtml.ja ?? '', /src="media\/hero\.png"/);
    assert.match(htmlRow.bodyHtml.en ?? '', /src="\.\/media\/hero\.png"/);
    assert.doesNotMatch(
      htmlRow.bodyHtml.ja ?? '',
      /src="\/themes\/folio\/media\//,
    );
  });
});
