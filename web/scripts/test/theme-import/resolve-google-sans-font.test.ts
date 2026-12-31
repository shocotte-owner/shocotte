import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  firstCssFontFamily,
  googleFontExportName,
  googleFontLocalName,
  googleSansCssVariable,
  pickGoogleFontStyles,
  pickGoogleFontSubsets,
  pickGoogleFontWeights,
  resolveGoogleSansFont,
} from '../../theme-import/resolve-google-sans-font';

describe('theme-import/resolve-google-sans-font', () => {
  /** クォート付き先頭ファミリーを返す */
  it('reads the first quoted family from a stack', () => {
    assert.equal(
      firstCssFontFamily(
        "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      ),
      'Inter',
    );
  });

  /** 先頭が汎用ファミリーならフォントを載さない */
  it('skips system-ui only stacks', () => {
    assert.equal(
      resolveGoogleSansFont("system-ui, -apple-system, 'Segoe UI', sans-serif"),
      null,
    );
  });

  /** 未知ファミリーは Google Fonts にしない */
  it('skips families that are not in Google Fonts data', () => {
    assert.equal(resolveGoogleSansFont("'Not A Real Font', sans-serif"), null);
  });

  /** Inter は Google Fonts にある。可変なので weight / style は省略 */
  it('resolves Inter from font-sans', () => {
    const resolved = resolveGoogleSansFont(
      "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    );

    assert.deepEqual(resolved, {
      family: 'Inter',
      exportName: 'Inter',
      localName: 'inter',
      subsets: ['latin'],
      weights: null,
      styles: null,
    });
  });

  /** font-data に variable が無いファミリーは weight が必須 */
  it('requires weights when font-data has no variable axis', () => {
    const resolved = resolveGoogleSansFont("'Lato', sans-serif");

    assert.equal(resolved?.exportName, 'Lato');
    assert.deepEqual(resolved?.weights, ['400', '700']);
    assert.equal(resolved?.styles, null);
  });

  /** italic しか無いファミリーは style を付ける */
  it('passes italic style when font-data has no normal', () => {
    const resolved = resolveGoogleSansFont("'Molle', cursive");

    assert.equal(resolved?.exportName, 'Molle');
    assert.deepEqual(resolved?.weights, ['400']);
    assert.deepEqual(resolved?.styles, ['italic']);
  });

  /** 可変フォントは weight を省略する */
  it('omits weights when the family is variable', () => {
    assert.equal(
      pickGoogleFontWeights(['100', '400', '700', 'variable']),
      null,
    );
  });

  /** 400/700 が無い静的フォントは先頭 weight を使う */
  it('falls back to the first listed weight', () => {
    assert.deepEqual(pickGoogleFontWeights(['300', '500']), ['300']);
  });

  /** latin が無い subset 一覧に latin を足さない */
  it('does not invent latin when font-data omits it', () => {
    assert.deepEqual(pickGoogleFontSubsets(['cyrillic']), ['cyrillic']);
    assert.deepEqual(pickGoogleFontSubsets(undefined), []);
  });

  /** normal がある style は省略する */
  it('omits style when normal is available', () => {
    assert.equal(pickGoogleFontStyles(['normal', 'italic']), null);
    assert.deepEqual(pickGoogleFontStyles(['italic']), ['italic']);
  });

  /** Open Sans は underscore export 名になる */
  it('maps spaced Google families to export names', () => {
    assert.equal(googleFontExportName('Open Sans'), 'Open_Sans');
    assert.equal(googleFontLocalName('Open_Sans'), 'openSans');
    assert.equal(googleSansCssVariable('e2e-import'), '--font-e2e-import-sans');
  });
});
