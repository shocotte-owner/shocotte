import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildThemeImportManifestJson,
  buildThemeImportManifestSample,
  parseThemeImportManifestJson,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from '../../theme-import/manifest';

describe('theme-import/manifest — core fields', () => {
  /** 説明のない旧 meta も取込可能なままとする */
  it('keeps legacy descriptions optional while MCP samples include guidance', () => {
    for (const description of [undefined, '', '  ']) {
      const result = parseThemeImportManifestJson(
        JSON.stringify({ slug: 'legacy', name: 'Legacy', description }),
      );
      assert.equal(result.description, undefined);
    }
    const sample = parseThemeImportManifestJson(
      buildThemeImportManifestJson(
        buildThemeImportManifestSample('new-theme', 'New Theme'),
      ),
    );
    assert.ok(sample.description);
  });

  /** 合法 JSON をパースする */
  it('parses a valid manifest', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'corp',
        name: '会社サイト',
        description: 'コーポレート',
      }),
    );

    assert.equal(manifest.slug, 'corp');
    assert.equal(manifest.name, '会社サイト');
    assert.equal(manifest.description, 'コーポレート');
  });

  /** slug 欠如は拒否する */
  it('rejects manifest without slug', () => {
    assert.throws(
      () =>
        parseThemeImportManifestJson(
          JSON.stringify({
            name: '会社サイト',
          }),
        ),
      /slug/i,
    );
  });

  /** media 配列をパースする */
  it('parses optional media paths', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'corp',
        name: '会社サイト',
        media: ['media/hero.png'],
      }),
    );

    assert.deepEqual(manifest.media, ['media/hero.png']);
  });

  /** 不正な media パスは拒否する */
  it('rejects invalid media paths', () => {
    assert.throws(
      () =>
        parseThemeImportManifestJson(
          JSON.stringify({
            slug: 'corp',
            name: '会社サイト',
            media: ['../secret.png'],
          }),
        ),
      /media/,
    );
  });

  /** ファイル名定数を固定する */
  it('uses a stable manifest file name', () => {
    assert.equal(THEME_IMPORT_MANIFEST_FILE_NAME, 'theme.import.meta.json');
    assert.match(
      buildThemeImportManifestJson({
        slug: 'corp',
        name: 'Corp',
        media: ['media/hero.png'],
      }),
      /"media"/,
    );
  });
});

describe('theme-import/manifest — i18n fields', () => {
  /** strings と topSections をパースする */
  it('parses strings and topSections locale maps', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': { ja: 'Member', en: 'Member' },
          'memberLogin.lead': {
            ja: '文庫へ',
            en: 'Continue',
          },
        },
        topSections: {
          html: [
            {
              bodyHtml: {
                ja: '<section class="hero">ja</section>',
                en: '<section class="hero">en</section>',
              },
            },
          ],
        },
      }),
    );

    assert.equal(manifest.strings?.['memberLogin.badge']?.ja, 'Member');
    assert.equal(
      manifest.topSections?.html?.[0]?.bodyHtml.en,
      '<section class="hero">en</section>',
    );
  });

  /** 単言語 string は主言語 ja へ正規化する */
  it('normalizes a plain string wire to ja locale map', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'corp',
        name: 'Corp',
        strings: {
          'memberLogin.badge': 'Member',
        },
      }),
    );

    assert.deepEqual(manifest.strings?.['memberLogin.badge'], { ja: 'Member' });
  });

  /** 不正な strings キーは拒否する */
  it('rejects invalid strings keys', () => {
    assert.throws(
      () =>
        parseThemeImportManifestJson(
          JSON.stringify({
            slug: 'corp',
            name: 'Corp',
            strings: {
              'member-login': { ja: 'x' },
            },
          }),
        ),
      /strings\.member-login/,
    );
  });

  /** 不正な locale コードは拒否する */
  it('rejects invalid locale codes in strings', () => {
    assert.throws(
      () =>
        parseThemeImportManifestJson(
          JSON.stringify({
            slug: 'corp',
            name: 'Corp',
            strings: {
              'memberLogin.badge': { 'bad locale': 'x' },
            },
          }),
        ),
      /locale code/i,
    );
  });

  /** manifest サンプルは渡した locale を locale マップに載せる */
  it('builds manifest sample with provided locale maps', () => {
    const sample = buildThemeImportManifestSample('folio', 'Folio');
    const json = buildThemeImportManifestJson(sample);

    assert.match(json, /"strings"/);
    assert.match(json, /"topSections"/);
    assert.equal(
      sample.strings?.['memberLogin.lead']?.en,
      'Continue to the library and your account.',
    );
  });
});
