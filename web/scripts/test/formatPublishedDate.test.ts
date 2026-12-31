import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FALLBACK_PUBLISHED_DATE_PATTERN,
  formatPublishedDate,
  productPublishedDatePatternForLocale,
  PUBLIC_PUBLISHED_DATE_FORMAT_KEY,
  publishedDatePatternsWithDefaults,
  resolvePublishedDatePattern,
} from '@/lib/formatPublishedDate';

const ISO = '2026-03-15T00:00:00+09:00';
const ISO_UNPADDED = '2026-03-05T00:00:00+09:00';

describe('formatPublishedDate', () => {
  /** 上書き・locale なしは機械向けフォールバック */
  it('formats as YYYY-MM-DD when pattern and locale are omitted', () => {
    assert.equal(FALLBACK_PUBLISHED_DATE_PATTERN, 'YYYY-MM-DD');
    assert.equal(formatPublishedDate(ISO), '2026-03-15');
  });

  /** ドット区切りサンプル（テーマ上書き） */
  it('applies a dotted zero-padded pattern override', () => {
    assert.equal(formatPublishedDate(ISO, 'YYYY.MM.DD'), '2026.03.15');
  });

  /** スラッシュ区切りサンプル */
  it('applies a slashed pattern', () => {
    assert.equal(formatPublishedDate(ISO, 'YYYY/MM/DD'), '2026/03/15');
  });

  /** 日本語のゼロ埋めなしサンプル */
  it('applies an unpadded Japanese pattern', () => {
    assert.equal(
      formatPublishedDate(ISO_UNPADDED, 'YYYY年M月D日'),
      '2026年3月5日',
    );
  });

  /** 空や不正は空文字 */
  it('returns empty string for blank or invalid input', () => {
    assert.equal(formatPublishedDate(null, 'YYYY.MM.DD'), '');
    assert.equal(formatPublishedDate('', 'YYYY.MM.DD'), '');
    assert.equal(formatPublishedDate('not-a-date', 'YYYY.MM.DD'), '');
  });
});

describe('formatPublishedDate bundled public translations', () => {
  /** 同梱の公開辞書からパターンを読む */
  it('reads published pattern from public locale JSON', () => {
    assert.equal(PUBLIC_PUBLISHED_DATE_FORMAT_KEY, 'ui.dateFormats.published');
    assert.equal(productPublishedDatePatternForLocale('ja'), 'YYYY年M月D日');
    assert.equal(productPublishedDatePatternForLocale('en'), 'M/D/YYYY');
  });

  /** patterns 省略時は翻訳から locale 連動 */
  it('formats with bundled translation when override is omitted', () => {
    assert.equal(formatPublishedDate(ISO, undefined, 'ja'), '2026年3月15日');
    assert.equal(formatPublishedDate(ISO, undefined, 'en'), '3/15/2026');
  });

  /** locale マップ上書きは翻訳より優先 */
  it('prefers theme map override over product translation', () => {
    const patterns = {
      ja: 'YYYY年M月D日',
      en: 'YYYY.MM.DD',
    };

    assert.equal(formatPublishedDate(ISO, patterns, 'en'), '2026.03.15');
  });

  /** 未入力 locale はフォールバック → 主言語の順 */
  it('falls back to fallbackLocale then primaryLocale in a map', () => {
    const patterns = {
      ja: 'YYYY年M月D日',
      en: '',
    };

    assert.equal(
      formatPublishedDate(ISO, patterns, 'en', {
        fallbackLocale: 'ja',
        primaryLocale: 'ja',
      }),
      '2026年3月15日',
    );
  });

  /** 空マップは同梱辞書へ */
  it('uses bundled translation when map has no usable entry', () => {
    assert.equal(formatPublishedDate(ISO, {}, 'en'), '3/15/2026');
    assert.equal(resolvePublishedDatePattern(undefined, 'ja'), 'YYYY年M月D日');
  });

  /** マップに無い locale を他言語の上書きへ落とさない */
  it('does not reuse another locale override when the map misses the locale', () => {
    assert.equal(
      formatPublishedDate(ISO, { ja: 'YYYY.MM.DD' }, 'en'),
      '3/15/2026',
    );
  });

  /** 単一 string は locale を無視（後方互換） */
  it('keeps a single string pattern for any locale', () => {
    assert.equal(formatPublishedDate(ISO, 'YYYY/MM/DD', 'en'), '2026/03/15');
  });

  /** 主言語サンプル＋同梱辞書で埋め */
  it('builds a map with primary override and bundled translations', () => {
    assert.deepEqual(publishedDatePatternsWithDefaults('YYYY.MM.DD', 'ja'), {
      ja: 'YYYY.MM.DD',
      en: 'M/D/YYYY',
    });
  });
});
