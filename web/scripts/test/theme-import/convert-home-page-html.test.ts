import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildHomeArticlesListMapSectionHtml } from '../../theme-import/catalog-list-map-snippets';
import {
  convertHomePageHtml,
  isHomePageTreeConvertedJsx,
  type HomePageTreeConvertedJsx,
} from '../../theme-import/convert-home-page-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

/**
 * corp page.home をセクション枠の木として変換する
 */
function convertCorpHome(): HomePageTreeConvertedJsx {
  const converted = convertHomePageHtml({
    slug: 'corp',
    html: readThemeImportFixturePath('corp/page.home.html'),
    skipLint: true,
  });
  assert.equal(isHomePageTreeConvertedJsx(converted), true);
  if (!isHomePageTreeConvertedJsx(converted)) {
    throw new Error('expected corp page.home to convert as a tree');
  }

  return converted;
}

describe('theme-import/convert-home-page-html — layout', () => {
  /** セクション枠が無い旧レイアウトは JSX 文字列のまま返す */
  it('returns a string for legacy page.home without top-section frames', () => {
    const html = readThemeImportFixturePath('valid/page.home.html');
    const converted = convertHomePageHtml({
      slug: 'e2e-import',
      html,
    });

    assert.equal(typeof converted, 'string');
    assert.equal(isHomePageTreeConvertedJsx(converted), false);
    if (typeof converted === 'string') {
      assert.match(converted, /settings\.siteName/);
      assert.match(converted, /articles\.data\.map/);
    }
  });

  /** html / articles 枠がある corp は木のまま変換する */
  it('keeps corp page.home as one tree with html and articles slots', () => {
    const converted = convertCorpHome();

    assert.match(converted.jsx, /className="flex flex-col"/);
    assert.match(converted.jsx, /htmlBodies\.map/);
    assert.match(converted.jsx, /showArticlesSection/);
    assert.match(converted.jsx, /articles\.data\.map/);
    assert.match(
      converted.jsx,
      /formatPublishedDate\(article\.publishedAt, publishedDatePatternsWithDefaults\("YYYY\.MM\.DD", publicI18n\.primaryLocale\), publicI18n\.locale/,
    );
    assert.match(
      converted.jsx,
      /dateTime=\{article\.publishedAt \?\? undefined}/,
    );
    assert.doesNotMatch(converted.jsx, /sections\.map/);
    assert.doesNotMatch(converted.jsx, /section\.heading/);
  });

  /** 1 枠だけの page.home は拒否する */
  it('rejects incomplete top-section frames', () => {
    const html = `<!-- page.home.html -->
<div data-shocotte-top-section="html">
  <div data-shocotte-slot="top-html-body"></div>
</div>`;

    assert.throws(
      () =>
        convertHomePageHtml({
          slug: 'demo',
          html,
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(
          error.message
            .split('\n')
            .some((line) =>
              themeImportViolationHasCode(line, 'top_section.missing'),
            ),
          true,
        );
        return true;
      },
    );
  });

  /** hero 枠は CMS 種別ではない */
  it('rejects leftover hero top-section attribute', () => {
    const html = `<!-- page.home.html -->
<section data-shocotte-top-section="hero">
  <h1>見出し</h1>
</section>
<div data-shocotte-top-section="html">
  <div data-shocotte-slot="top-html-body"></div>
</div>
<section data-shocotte-top-section="articles">
  ${buildHomeArticlesListMapSectionHtml('space-y-4')}
</section>`;

    assert.throws(
      () =>
        convertHomePageHtml({
          slug: 'demo',
          html,
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(
          error.message
            .split('\n')
            .some((line) =>
              themeImportViolationHasCode(line, 'top_section.unknown'),
            ),
          true,
        );
        return true;
      },
    );
  });
});

describe('theme-import/convert-home-page-html — tree fidelity', () => {
  /** 枠外のページ本体は取込を拒否する */
  it('rejects unmarked sibling chrome outside top-section frames', () => {
    const html = `<!-- page.home.html -->
<div class="flex flex-col">
  <p class="chrome-before">e2e-chrome-before</p>
  <div data-shocotte-top-section="html" data-shocotte-section="html">
    <div data-shocotte-slot="top-html-body"></div>
  </div>
  <section data-shocotte-top-section="articles" data-shocotte-section="articles">
    ${buildHomeArticlesListMapSectionHtml('space-y-4')}
  </section>
</div>`;

    assert.throws(
      () =>
        convertHomePageHtml({
          slug: 'demo',
          html,
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(
          error.message
            .split('\n')
            .some((line) =>
              themeImportViolationHasCode(line, 'top_section.outside_markup'),
            ),
          true,
        );
        return true;
      },
    );
  });

  /** テスト corp の枠外ヒーローは skipLint 時だけ静的に残る */
  it('preserves unmarked hero chrome as static text', () => {
    const converted = convertCorpHome();

    assert.match(converted.jsx, /未来を創る、確かな技術力/);
    assert.match(converted.jsx, /次世代のビジネスソリューション/);
    assert.match(converted.jsx, /src="\/placeholder\.jpg"/);
    assert.doesNotMatch(converted.jsx, /section\.badge/);
    assert.doesNotMatch(converted.jsx, /section\.image/);
    assert.doesNotMatch(converted.jsx, /settings\.home/);
  });

  /** page.home の記事 list-map は categoryLabel bind を展開する */
  it('converts page.home article category badge bind', () => {
    const converted = convertCorpHome();

    assert.match(converted.jsx, /article\.categoryLabel/);
    assert.match(converted.jsx, /\{article\.categoryLabel \?\? ''}/);
  });
});
