import { parseThemeImportManifestJson } from '@/lib/themeImportManifest';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { getThemePartById } from '../../theme-import/catalog';
import { THEME_IMPORT_TOP_SECTIONS_PREFIX } from '../../theme-import/cli-meta';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { emitThemePackage } from '../../theme-import/emit-theme-package';
import { buildThemeImportTopSectionsLine } from '../../theme-import/import-theme-top-sections-cli';
import {
  lintI18nKeysInHtml,
  lintProductUiKeywordsInJsx,
} from '../../theme-import/lint-part-html-i18n';
import {
  lintThemeImportManifestI18n,
  THEME_IMPORT_STRINGS_MAX_CHARS,
} from '../../theme-import/theme-import-manifest-i18n';
import {
  THEME_IMPORT_PRODUCT_UI_STRING_HINTS,
  THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY,
} from '../../theme-import/theme-import-product-ui';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

const listTitleJa = THEME_IMPORT_PRODUCT_UI_STRING_HINTS.find(
  (hint) =>
    THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[hint] === 'ui.articles.listTitle',
);

describe('theme-import/theme-import-manifest-i18n — locale maps', () => {
  /** ja-only strings は受理する */
  it('accepts ja-only strings without requiring every product locale', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': { ja: 'Member' },
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.equal(result.violations.length, 0);
    assert.equal(result.warnings.length, 0);
  });

  /** locale マップが空なら拒否する */
  it('rejects strings with an empty locale map', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': {},
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.no_locale'),
      ),
    );
  });

  /** 未登録 locale は拒否する */
  it('rejects extra locale codes in strings', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': { ja: 'Member', en: 'Member', fr: 'Member' },
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.extra_locale'),
      ),
    );
  });

  /** 空 locale 値は拒否する */
  it('rejects empty locale values in strings', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': { ja: 'Member', en: '' },
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.empty_locale'),
      ),
    );
  });
});

describe('theme-import/theme-import-manifest-i18n — strings limits', () => {
  /** strings 長文は拒否する */
  it('rejects strings values longer than the short-ui limit', () => {
    const tooLong = 'x'.repeat(THEME_IMPORT_STRINGS_MAX_CHARS + 1);
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.lead': { ja: tooLong, en: 'Short' },
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.strings_too_long'),
      ),
    );
  });
});

describe('theme-import/lint-part-html-i18n', () => {
  /** i18n-key は manifest strings に存在する必要がある */
  it('requires manifest strings for i18n-key attributes', () => {
    const html = '<p data-shocotte-i18n-key="memberLogin.lead">preview</p>';
    const violations = lintI18nKeysInHtml(html, 'page.member-login.html', {
      'memberLogin.badge': { ja: 'Member', en: 'Member' },
    });

    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.missing_strings_key'),
      ),
    );
  });

  /** 変換後 JSX に製品共有文言が残っていたら拒否する */
  it('flags product ui keywords left in converted jsx', () => {
    assert.notEqual(listTitleJa, undefined);
    const violations = lintProductUiKeywordsInJsx(
      `<h1>${listTitleJa}</h1>`,
      'page.article-list.jsx',
    );

    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(line, 'i18n.product_ui_keyword_in_emit'),
      ),
    );
  });
});

describe('theme-import/convert-part-html — i18n-key', () => {
  /** i18n-key 属性は ts() へ置換し属性自体は落とす */
  it('replaces data-shocotte-i18n-key with ts() and strips the attribute', () => {
    const jsx = convertThemePartHtml({
      slug: 'folio',
      partId: 'page.member-login',
      skipLint: true,
      html: `<div class="theme-folio">
  <p data-shocotte-i18n-key="memberLogin.lead" class="lead">preview</p>
</div>`,
    });

    assert.match(jsx, /\{ts\('memberLogin\.lead'\)}/);
    assert.doesNotMatch(jsx, /data-shocotte-i18n-key/);
    assert.doesNotMatch(jsx, />preview</);
  });
});

describe('theme-import/import-theme-top-sections-cli — manifest merge', () => {
  /** manifest topSections の locale マップが CLI JSON に載る */
  it('merges manifest bodyHtml locale maps into SHOCOTTE_TOP_SECTIONS output', () => {
    const inputDir = mkdtempSync(join(tmpdir(), 'shocotte-top-sections-i18n-'));

    try {
      const pageHomeFile = getThemePartById('page.home').inputFileName;
      writeFileSync(
        join(inputDir, pageHomeFile),
        `<div>
  <div data-shocotte-top-section="html">
    <div data-shocotte-slot="top-html-body"><section class="hero">preview</section></div>
  </div>
  <div data-shocotte-top-section="articles"><div data-shocotte-slot="articles"></div></div>
</div>`,
        'utf8',
      );
      writeFileSync(
        join(inputDir, 'theme.import.meta.json'),
        JSON.stringify({
          slug: 'folio',
          name: 'Folio',
          topSections: {
            html: [
              {
                bodyHtml: {
                  ja: '<section class="hero">ja hero</section>',
                  en: '<section class="hero">en hero</section>',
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
      assert.deepEqual(htmlRow?.bodyHtml, {
        ja: '<section class="hero">ja hero</section>',
        en: '<section class="hero">en hero</section>',
      });
    } finally {
      rmSync(inputDir, { recursive: true, force: true });
    }
  });

  /** topSections 無し取込でも bodyHtml は ja locale マップになる */
  it('wraps extracted html without manifest topSections in ja locale map', () => {
    const inputDir = mkdtempSync(
      join(tmpdir(), 'shocotte-top-sections-fallback-'),
    );

    try {
      const pageHomeFile = getThemePartById('page.home').inputFileName;
      writeFileSync(
        join(inputDir, pageHomeFile),
        `<div>
  <div data-shocotte-top-section="html">
    <div data-shocotte-slot="top-html-body"><section class="hero">preview</section></div>
  </div>
</div>`,
        'utf8',
      );
      writeFileSync(
        join(inputDir, 'theme.import.meta.json'),
        JSON.stringify({
          slug: 'folio',
          name: 'Folio',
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
      assert.deepEqual(htmlRow?.bodyHtml, {
        ja: '<section class="hero">preview</section>',
      });
    } finally {
      rmSync(inputDir, { recursive: true, force: true });
    }
  });
});

describe('theme-import/i18n emit integration', () => {
  /** manifest strings から theme.i18n.json を emit する */
  it('emits theme.i18n.json and ts() references', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-i18n-emit-'));

    try {
      const jsx = convertThemePartHtml({
        slug: 'folio',
        partId: 'page.member-login',
        skipLint: true,
        html: `<div class="theme-folio">
  <span data-shocotte-i18n-key="memberLogin.badge" class="badge">Member</span>
</div>`,
      });

      assert.match(jsx, /\{ts\('memberLogin\.badge'\)}/);
      assert.equal(
        lintProductUiKeywordsInJsx(jsx, 'page.member-login').length,
        0,
      );

      emitThemePackage({
        slug: 'folio',
        outputRoot,
        convertedParts: {
          // language=JSX
          'layout.shell': `<div className="theme-folio"><main>{children}</main></div>`,
          'page.member-login': jsx,
        },
        themeI18nStrings: {
          'memberLogin.badge': { ja: 'Member', en: 'Member' },
        },
      });

      const themeI18n = JSON.parse(
        readFileSync(join(outputRoot, 'folio/theme.i18n.json'), 'utf8'),
      ) as Record<string, Record<string, string>>;

      assert.equal(themeI18n['memberLogin.badge']?.en, 'Member');
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});
