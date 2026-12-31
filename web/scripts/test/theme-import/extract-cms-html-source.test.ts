import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { emitThemePackage } from '../../theme-import/emit-theme-package';
import {
  CMS_HTML_SOURCE_FILE_NAME,
  joinPartHtmlForCmsSource,
} from '../../theme-import/extract-cms-html-source';
import { WEB_ROOT } from '../helpers/paths';
import { buildConvertedPartsFromFixtureDir } from '../helpers/theme-import-fixtures';

describe('theme-import/extract-cms-html-source', () => {
  /** 差し込み印の中が空でも部品ファイルの class は残す */
  it('keeps part html classes when the top-html-body slot is empty', () => {
    const html = `<!-- page.home.html -->
<section class="bg-gradient-to-br from-slate-900">hero</section>
<div data-shocotte-slot="top-html-body"></div>`;
    const source = joinPartHtmlForCmsSource([html]);
    assert.match(source, /from-slate-900/);
    assert.match(source, /data-shocotte-slot="top-html-body"/);
  });

  /** 複数部品を連結する */
  it('joins provided part html files', () => {
    const source = joinPartHtmlForCmsSource([
      '<header class="bg-accent"></header>',
      '<section class="from-slate-900"></section>',
    ]);
    assert.match(source, /bg-accent/);
    assert.match(source, /from-slate-900/);
  });

  /** ヘッダ高・カード余白・グラデ class がソースから落ちたら fail */
  it('keeps spacing and gradient utility classes from part html', () => {
    const source = joinPartHtmlForCmsSource([
      '<header class="h-16"></header>',
      '<article class="p-8 from-slate-900"></article>',
    ]);
    assert.match(source, /h-16/);
    assert.match(source, /p-8/);
    assert.match(source, /from-slate-900/);
  });

  /** 空材料に utility を捏造しない */
  it('does not invent utility classes for empty source', () => {
    const source = joinPartHtmlForCmsSource(['']);
    assert.doesNotMatch(source, /h-16/);
    assert.doesNotMatch(source, /p-8/);
    assert.doesNotMatch(source, /from-slate-900/);
  });

  /** 部品 HTML は cms-html-source.ts に残る */
  it('writes part html into cms-html-source.ts on emit', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-cms-html-source-'));
    const html =
      '<section class="-mt-8 shadow-xl bg-gradient-to-br from-slate-900">hero</section>';

    try {
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          'e2e-import',
          'valid',
        ),
        cmsHtmlSource: html,
      });

      const source = readFileSync(
        join(outputRoot, 'e2e-import', CMS_HTML_SOURCE_FILE_NAME),
        'utf8',
      );
      const layoutSource = readFileSync(
        join(outputRoot, 'e2e-import', 'layout.tsx'),
        'utf8',
      );
      assert.match(source, /from-slate-900/);
      assert.match(source, /-mt-8/);
      assert.match(source, /shadow-xl/);
      assert.match(
        source,
        /class="-mt-8 shadow-xl bg-gradient-to-br from-slate-900"/,
      );
      assert.match(layoutSource, /min-h-screen/);
      assert.match(source, /min-h-screen/);
      assert.doesNotMatch(source, /class=\\"/);
      assert.doesNotMatch(
        readFileSync(join(outputRoot, 'e2e-import', 'index.ts'), 'utf8'),
        /cms-html-source/,
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('public css scans operator html sources', () => {
  /** globals.css は契約ファイルと管理 HTML だけを @source する */
  it('declares @source for the theme contract and live top html', () => {
    const css = readFileSync(join(WEB_ROOT, 'src/app/globals.css'), 'utf8');
    assert.match(css, /@source '\.\.\/themes\/\*\*\/cms-html-source\.ts'/);
    assert.match(css, /@source '\.\.\/themes\/\*\*\/cms-live-top-source\.ts'/);
    assert.doesNotMatch(css, /@source '\.\.\/themes\/\*\*\/\*\.\{ts,tsx\}'/);
    assert.doesNotMatch(css, /cms-html-source\.html/);
    assert.doesNotMatch(css, /database\/seeders/);
    assert.equal(CMS_HTML_SOURCE_FILE_NAME, 'cms-html-source.ts');
  });
});

describe('admin top html field keeps source classes', () => {
  /** TOP html 欄は TipTap を使わずソース textarea にする */
  it('does not route top html through tiptap', () => {
    const fields = readFileSync(
      join(WEB_ROOT, 'src/components/admin/TopSectionDraftFields.tsx'),
      'utf8',
    );
    const sourceField = readFileSync(
      join(WEB_ROOT, 'src/components/admin/AdminHtmlSourceField.tsx'),
      'utf8',
    );
    assert.match(fields, /AdminHtmlSourceField/);
    assert.doesNotMatch(fields, /AdminRichHtmlSettingField/);
    assert.doesNotMatch(fields, /RichTextEditor/);
    assert.match(sourceField, /AdminTextarea/);
    assert.doesNotMatch(sourceField, /RichTextEditor/);
    assert.doesNotMatch(sourceField, /@tiptap/);
  });
});
