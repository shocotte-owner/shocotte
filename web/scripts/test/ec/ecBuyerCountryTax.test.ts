/**
 * 購入者の国・地域による不課税の行と、税の行の見出しの判定
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  initialEcBuyerCountry,
  isEcFullyUntaxed,
  isEcUntaxedLine,
} from '@/lib/ecBuyerCountryTax';

describe('isEcUntaxedLine', () => {
  /** 不課税はデジタル商品の行だけ */
  it('untaxes only digital lines of an outside-scope order', () => {
    assert.equal(isEcUntaxedLine('outside_scope', 'digital'), true);
    assert.equal(isEcUntaxedLine('outside_scope', 'physical'), false);
    assert.equal(isEcUntaxedLine('domestic', 'digital'), false);
    assert.equal(isEcUntaxedLine(undefined, 'digital'), false);
  });
});

describe('isEcFullyUntaxed', () => {
  const digital = { fulfillmentType: 'digital' };
  const physical = { fulfillmentType: 'physical' };

  /** 全てデジタルなら見出しを不課税にする */
  it('is true only when every line is untaxed', () => {
    assert.equal(isEcFullyUntaxed('outside_scope', [digital, digital]), true);
    assert.equal(isEcFullyUntaxed('outside_scope', [digital, physical]), false);
    assert.equal(isEcFullyUntaxed('domestic', [digital]), false);
  });

  /** 行が無いときは不課税にしない */
  it('is false for no lines', () => {
    assert.equal(isEcFullyUntaxed('outside_scope', []), false);
  });
});

describe('initialEcBuyerCountry', () => {
  const single = { JP: { ja: '日本' } };
  const several = { JP: { ja: '日本' }, US: { ja: 'アメリカ合衆国' } };

  /** 国が 1 つだけなら未選択でもその国にする */
  it('selects the only country when nothing is selected', () => {
    assert.equal(initialEcBuyerCountry(true, null, single), 'JP');
    assert.equal(initialEcBuyerCountry(true, '', single), 'JP');
  });

  /** 複数の国・選択済み・OFF・空の一覧では変えない */
  it('keeps the draft value otherwise', () => {
    assert.equal(initialEcBuyerCountry(true, null, several), null);
    assert.equal(initialEcBuyerCountry(true, 'US', single), 'US');
    assert.equal(initialEcBuyerCountry(false, null, single), null);
    assert.equal(initialEcBuyerCountry(true, null, {}), null);
  });
});
