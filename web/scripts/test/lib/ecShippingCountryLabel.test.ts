import { countryOptionLabel } from '@/lib/ecShippingCountryLabel';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/ecShippingCountryLabel', () => {
  const names = { ja: '日本', en: 'Japan' };

  /** 表示中の言語の国名を返す */
  it('uses the active locale and falls back to ja then en', () => {
    assert.equal(countryOptionLabel(names, 'en'), 'Japan');
    assert.equal(countryOptionLabel(names, 'ja'), '日本');
    assert.equal(countryOptionLabel({ en: 'Japan' }, 'fr'), 'Japan');
  });
});
