import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  THEME_IMPORT_GLOBAL_CONSTRAINTS,
  getThemePartById,
} from '../../theme-import/catalog';

describe('theme-import/catalog — page.home slots', () => {
  /** page.home は運用塊を html 枠内に置く。枠外への穴埋めを禁止する */
  it('page.home constraints put operator html inside the html slot', () => {
    const constraints = [...getThemePartById('page.home').htmlConstraints];
    assert.ok(
      constraints.some((text) => text.includes('運用者が書く塊は html 枠')),
    );
    assert.ok(constraints.some((text) => text.includes('二重になる')));
    assert.ok(
      constraints.some((text) => text.includes('ページ本体を枠外に置かない')),
    );
    assert.ok(constraints.some((text) => text.includes('インライン SVG')));
    assert.equal(
      constraints.some((text) =>
        text.includes('枠の外のマークアップは静的デザインとして残す'),
      ),
      false,
    );
    assert.equal(
      constraints.some((text) => text.includes('静的クローム')),
      false,
    );
  });

  /** 直下 section で html 行を切り、デザイン種名では切らない */
  it('splits html rows on direct sections not design names', () => {
    const constraints = [...getThemePartById('page.home').htmlConstraints];
    assert.ok(
      constraints.some((text) =>
        text.includes('1 要素 = 1 つの type: html 行'),
      ),
    );
    assert.ok(constraints.some((text) => text.includes('ネスト')));
    assert.ok(constraints.some((text) => text.includes('デザイン種名')));
    assert.ok(constraints.some((text) => text.includes('相対 href')));
    assert.equal(
      constraints.some((text) =>
        text.includes('つながって見える塊を CMS 側で分割しない'),
      ),
      false,
    );
  });

  /** theme.import.meta.json の media は取込材料。公開 URL 化は CMS Media */
  it('documents theme media as import material for CMS Media', () => {
    const constraints = [...getThemePartById('page.home').htmlConstraints];
    assert.ok(constraints.some((text) => text.includes('media')));
    assert.ok(constraints.some((text) => text.includes('CMS Media')));
    assert.equal(
      constraints.some((text) => text.includes('/themes/{slug}/media')),
      false,
    );
  });
});

describe('theme-import/catalog — page.home globals', () => {
  /** font-sans 先頭が Google なら stylesheet で読み、next/font は書かない */
  it('tells authors font-sans can load a Google font file', () => {
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('font-sans'),
      ),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('layout に next/font は書かない'),
      ),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) => text.includes('警告')),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) => text.includes('太さ')),
    );
  });

  /** 部品 HTML は公開サイトの Tailwind に合わせる。バージョン・Play CDN は書かない */
  it('tells authors to match public Tailwind without a version number', () => {
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('公開サイトと同じ Tailwind'),
      ),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('プレビュー専用の別エンジン'),
      ),
    );
    assert.equal(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) => /v[0-9]/.test(text)),
      false,
    );
    const catalogCopy = [
      ...THEME_IMPORT_GLOBAL_CONSTRAINTS,
      ...getThemePartById('page.home').htmlConstraints,
    ].join('\n');
    assert.doesNotMatch(catalogCopy, /cdn\.tailwindcss/i);
    assert.doesNotMatch(catalogCopy, /play\.tailwindcss/i);
    assert.doesNotMatch(catalogCopy, /Tailwind CSS v\d/);
  });

  /** 公開 CSS の材料は契約ファイルと、反映が書く管理 HTML で分かれる */
  it('points css source to the theme contract and live top html', () => {
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('cms-html-source.ts'),
      ),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('cms-live-top-source.ts'),
      ),
    );
    assert.ok(
      THEME_IMPORT_GLOBAL_CONSTRAINTS.some((text) =>
        text.includes('cms-html-source.ts は書き換えない'),
      ),
    );
    assert.equal(
      getThemePartById('page.home').htmlConstraints.some((text) =>
        text.includes('公開 CSS に載らない'),
      ),
      false,
    );
  });
});
