import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { productPublishedDatePatternForLocale } from '@/lib/formatPublishedDate';
import { formatPublishedDate } from '@/themes/journal/components/formatDate';

const ISO = '2026-03-15T00:00:00+09:00';

describe('journal formatPublishedDate', () => {
  /** 公開同梱辞書に連動する */
  it('uses public bundled dateFormats.published', () => {
    assert.equal(productPublishedDatePatternForLocale('ja'), 'YYYY年M月D日');
    assert.equal(productPublishedDatePatternForLocale('en'), 'M/D/YYYY');
    assert.equal(formatPublishedDate(ISO, 'ja'), '2026年3月15日');
    assert.equal(formatPublishedDate(ISO, 'en'), '3/15/2026');
  });

  /** TS の ja/en 専用表には依存しない */
  it('does not keep a fixed ja format for en', () => {
    assert.notEqual(formatPublishedDate(ISO, 'en'), '2026年3月15日');
  });
});
