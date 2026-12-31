import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { publishedDatePatternFromSample } from '../../theme-import/published-date-pattern';

describe('theme-import/published-date-pattern', () => {
  /** ドット・スラッシュ・ハイフンを読む */
  it('reads numeric separators and zero-padding from the sample', () => {
    assert.equal(publishedDatePatternFromSample('2026.03.15'), 'YYYY.MM.DD');
    assert.equal(publishedDatePatternFromSample('2026/03/15'), 'YYYY/MM/DD');
    assert.equal(publishedDatePatternFromSample('2026-03-15'), 'YYYY-MM-DD');
    assert.equal(publishedDatePatternFromSample('2026.3.5'), 'YYYY.M.D');
  });

  /** 日本語サンプルを読む */
  it('reads Japanese era-less date samples', () => {
    assert.equal(
      publishedDatePatternFromSample('2026年3月15日'),
      'YYYY年M月DD日',
    );
    assert.equal(
      publishedDatePatternFromSample('2026年3月5日'),
      'YYYY年M月D日',
    );
    assert.equal(
      publishedDatePatternFromSample('2026年03月15日'),
      'YYYY年MM月DD日',
    );
  });

  /** 前後の空白やラベル付きでも日付部分を使う */
  it('ignores surrounding whitespace and finds a date inside the text', () => {
    assert.equal(
      publishedDatePatternFromSample('  2026.03.15\n'),
      'YYYY.MM.DD',
    );
    assert.equal(
      publishedDatePatternFromSample('公開: 2026年3月15日'),
      'YYYY年M月DD日',
    );
  });

  /** 日付に見えないサンプルは null（同梱翻訳へ） */
  it('returns null when the sample is not a date', () => {
    assert.equal(publishedDatePatternFromSample('公開日'), null);
    assert.equal(publishedDatePatternFromSample(''), null);
  });
});
