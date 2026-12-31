import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  googleFontsStylesheetHref,
  googleSansImportWarning,
} from '../../theme-import/emit-theme-layout-font';
import {
  buildTokensCss,
  emitThemePackage,
} from '../../theme-import/emit-theme-package';
import { buildConvertedPartsFromFixtureDir } from '../helpers/theme-import-fixtures';

const E2E_IMPORT_SLUG = 'e2e-import';

describe('theme-import/emit-theme-layout-font', () => {
  /** 取込 layout に next/font が載ったらデグレ（コンパイルでサイトが落ちる） */
  it('does not import next/font when font-sans starts with Inter', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-theme-font-'));

    try {
      emitThemePackage({
        slug: E2E_IMPORT_SLUG,
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          E2E_IMPORT_SLUG,
          'valid',
        ),
        tokenOverrides: {
          'font-sans': "'Inter', system-ui, sans-serif",
        },
      });

      const layoutSource = readFileSync(
        join(outputRoot, E2E_IMPORT_SLUG, 'layout.tsx'),
        'utf8',
      );
      assert.doesNotMatch(layoutSource, /from 'next\/font\/google'/);
      assert.match(
        layoutSource,
        /href=['"]https:\/\/fonts\.googleapis\.com\/css2\?family=Inter&display=swap['"]/,
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('theme-import/emit-theme-layout-font — static Google fonts', () => {
  /** 静的ファミリーは CSS2 に font-data の weight を付ける */
  it('passes weight from font-data in the Google Fonts stylesheet URL', () => {
    const outputRoot = mkdtempSync(
      join(tmpdir(), 'shocotte-theme-font-static-'),
    );

    try {
      emitThemePackage({
        slug: E2E_IMPORT_SLUG,
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          E2E_IMPORT_SLUG,
          'valid',
        ),
        tokenOverrides: {
          'font-sans': "'Lato', sans-serif",
        },
      });

      const layoutSource = readFileSync(
        join(outputRoot, E2E_IMPORT_SLUG, 'layout.tsx'),
        'utf8',
      );
      assert.doesNotMatch(layoutSource, /from 'next\/font\/google'/);
      assert.match(layoutSource, /family=Lato:wght@400;700/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  /** italic のみのファミリーは ital,wght を付ける */
  it('passes italic axis when font-data has no normal style', () => {
    const href = googleFontsStylesheetHref("'Molle', cursive");
    assert.match(href, /family=Molle:ital,wght@1,400/);
    assert.doesNotMatch(href, /next\/font/);
  });

  /** valid fixture は Google ファミリー無し。next/font も stylesheet も載ったらデグレ */
  it('does not load next/font or Google Fonts for system-ui fixtures', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-theme-font-sys-'));

    try {
      emitThemePackage({
        slug: E2E_IMPORT_SLUG,
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          E2E_IMPORT_SLUG,
          'valid',
        ),
      });

      const layoutSource = readFileSync(
        join(outputRoot, E2E_IMPORT_SLUG, 'layout.tsx'),
        'utf8',
      );
      assert.doesNotMatch(layoutSource, /from 'next\/font\/google'/);
      assert.doesNotMatch(layoutSource, /fonts\.googleapis\.com/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  /** Inter の font-sans は tokens.css にスタックをそのまま書く */
  it('writes the font-sans stack without a next/font variable prefix', () => {
    const css = buildTokensCss('corp', {
      'font-sans': "'Inter', system-ui, sans-serif",
    });
    assert.match(css, /--shocotte-font-sans:\s*'Inter', system-ui, sans-serif/);
    assert.doesNotMatch(css, /--font-corp-sans/);
    assert.doesNotMatch(css, /@import/);
  });

  /** system-ui のみなら Google 変数を足さない */
  it('does not prefix a next/font variable for system-ui stacks', () => {
    const css = buildTokensCss('demo', {
      'font-sans': 'system-ui, sans-serif',
    });
    assert.match(css, /--shocotte-font-sans:\s*system-ui, sans-serif;/);
    assert.doesNotMatch(css, /--font-demo-sans/);
  });

  /** 一覧に無い名前付きファミリーは警告。取込は止めない */
  it('warns when the first family is not in Google Fonts data', () => {
    assert.deepEqual(googleSansImportWarning("'Not A Real Font', sans-serif"), {
      code: 'font.not_in_google_fonts',
      family: 'Not A Real Font',
    });
    assert.equal(
      googleFontsStylesheetHref("'Not A Real Font', sans-serif"),
      '',
    );
    assert.equal(googleSansImportWarning("'Inter', sans-serif"), null);
    assert.equal(googleSansImportWarning('system-ui, sans-serif'), null);
  });
});

describe('theme-import/buildTokensCss — colors', () => {
  /** fixture の accent hex が tokens.css から消えたら fail */
  it('writes the fixture accent hex into tokens.css', () => {
    const css = buildTokensCss('e2e-import', { accent: '#a855f7' });
    assert.match(css, /--shocotte-accent:\s*#a855f7/);
    assert.match(css, /--color-accent:\s*var\(--shocotte-accent\)/);
  });

  /** 色トークン無しなら default の accent。fixture 色が紛れ込んだら fail */
  it('keeps default accent when no color token is given', () => {
    const css = buildTokensCss('demo', {});
    assert.match(css, /--shocotte-accent:\s*#1e73be/);
    assert.doesNotMatch(css, /#a855f7/);
  });
});
