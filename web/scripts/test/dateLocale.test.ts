import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { de, enGB, enUS, fr, ja } from 'date-fns/locale';

import { dateFnsLocale } from '@/lib/dateLocale';

describe('dateFnsLocale', () => {
  /** ja は date-fns の ja を返す */
  it('returns date-fns ja for ja', () => {
    assert.equal(dateFnsLocale('ja'), ja);
  });

  /** en / en-US は date-fns の enUS を返す */
  it('returns date-fns enUS for English tags', () => {
    assert.equal(dateFnsLocale('en'), enUS);
    assert.equal(dateFnsLocale('en-US'), enUS);
  });

  /** 地域付き英語は enUS に落とさない */
  it('keeps en-GB as enGB', () => {
    assert.equal(dateFnsLocale('en-GB'), enGB);
    assert.equal(dateFnsLocale('en_GB'), enGB);
    assert.notEqual(dateFnsLocale('en-GB'), enUS);
  });

  /** ja 以外を一律 enUS にしない */
  it('does not map every non-ja locale to enUS', () => {
    assert.equal(dateFnsLocale('de'), de);
    assert.equal(dateFnsLocale('fr'), fr);
    assert.notEqual(dateFnsLocale('de'), enUS);
    assert.notEqual(dateFnsLocale('fr'), enUS);
  });

  /** 未指定・空は ja に落とす */
  it('falls back to ja when locale is missing', () => {
    assert.equal(dateFnsLocale(undefined), ja);
    assert.equal(dateFnsLocale(null), ja);
    assert.equal(dateFnsLocale(''), ja);
  });
});
