import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatAdminDate, formatAdminDateTime } from '@/lib/adminI18nHelpers';
import { intlDisplayLocale } from '@/lib/intlDisplayLocale';

const ISO = '2026-03-15T03:00:00.000Z';
const TZ = 'Asia/Tokyo';

describe('admin date format locale', () => {
  /** Admin locale を Intl へ渡す（短いタグの正規化のみ） */
  it('canonicalizes Admin locale tags without forcing en-US', () => {
    assert.equal(intlDisplayLocale('ja'), 'ja');
    assert.equal(intlDisplayLocale('en'), 'en');
    assert.equal(intlDisplayLocale('en-GB'), 'en-GB');
    assert.equal(intlDisplayLocale('en_GB'), 'en-GB');
    assert.equal(intlDisplayLocale('de'), 'de');
  });

  /** ja 以外を一律 en-US に落とさない */
  it('does not map every non-ja locale to en-US', () => {
    assert.notEqual(intlDisplayLocale('de'), 'en-US');
    assert.notEqual(intlDisplayLocale('en-GB'), 'en-US');
    assert.notEqual(intlDisplayLocale('fr'), 'en-US');
  });

  /** 日付のみは Admin locale の標準形（TZ 固定） */
  it('formats date with Admin locale, not a fixed app locale', () => {
    assert.equal(formatAdminDate(ISO, 'ja', TZ), '2026/3/15');
    assert.equal(formatAdminDate(ISO, 'en', TZ), '3/15/2026');
    assert.equal(formatAdminDate(ISO, 'en-GB', TZ), '15/03/2026');
    assert.equal(formatAdminDate(ISO, 'de', TZ), '15.3.2026');
  });

  /** 日時は Admin locale の標準形（TZ 固定） */
  it('formats date-time with Admin locale', () => {
    assert.equal(formatAdminDateTime(ISO, 'ja', TZ), '2026/3/15 12:00:00');
    assert.equal(formatAdminDateTime(ISO, 'en', TZ), '3/15/2026, 12:00:00 PM');
    assert.equal(formatAdminDateTime(ISO, 'de', TZ), '15.3.2026, 12:00:00');
  });

  /** 同じ ISO でも locale が違えば表示が分かれる（APP_LOCALE 固定の否定） */
  it('does not keep one format when Admin locale changes', () => {
    assert.notEqual(
      formatAdminDate(ISO, 'ja', TZ),
      formatAdminDate(ISO, 'en', TZ),
    );
    assert.notEqual(
      formatAdminDate(ISO, 'en', TZ),
      formatAdminDate(ISO, 'en-GB', TZ),
    );
  });
});
