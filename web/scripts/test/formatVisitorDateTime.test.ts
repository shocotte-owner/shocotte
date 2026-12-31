import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatVisitorDateTime } from '@/lib/formatVisitorDateTime';
import { intlDisplayLocale } from '@/lib/intlDisplayLocale';

const ISO = '2026-03-15T03:00:00.000Z';

describe('formatVisitorDateTime', () => {
  /** 訪問者 locale で Intl 整形する */
  it('formats with visitor locale via Intl', () => {
    assert.equal(
      formatVisitorDateTime(ISO, 'ja'),
      new Date(ISO).toLocaleString('ja'),
    );
    assert.equal(
      formatVisitorDateTime(ISO, 'en'),
      new Date(ISO).toLocaleString('en'),
    );
    assert.equal(
      formatVisitorDateTime(ISO, 'de'),
      new Date(ISO).toLocaleString('de'),
    );
  });

  /** locale が違えば表示が分かれる */
  it('does not keep one format when visitor locale changes', () => {
    assert.notEqual(
      formatVisitorDateTime(ISO, 'ja'),
      formatVisitorDateTime(ISO, 'en'),
    );
    assert.notEqual(
      formatVisitorDateTime(ISO, 'en'),
      formatVisitorDateTime(ISO, 'de'),
    );
  });

  /** 短いタグ正規化を共有する（en_GB → en-GB） */
  it('uses shared intlDisplayLocale normalization', () => {
    assert.equal(intlDisplayLocale('en_GB'), 'en-GB');
    assert.equal(
      formatVisitorDateTime(ISO, 'en_GB'),
      new Date(ISO).toLocaleString('en-GB'),
    );
    assert.notEqual(intlDisplayLocale('de'), 'en-US');
  });

  /** 不正な ISO はそのまま返す */
  it('returns the original string when the ISO is invalid', () => {
    assert.equal(formatVisitorDateTime('not-a-date', 'ja'), 'not-a-date');
  });
});
