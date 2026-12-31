import {
  formatPublicEcOfferValue,
  publicEcOfferLabels,
} from '@/lib/ecPriceSteps';
import { formatPublicEcPrice } from '@/lib/ecProducts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/ecProducts', () => {
  /** 設定が無い呼び出しは JPY を末尾にする。画面言語では変えない */
  it('appends JPY when the currency format is omitted', () => {
    assert.equal(formatPublicEcPrice(1500, 'ja'), '1,500 JPY');
    assert.equal(formatPublicEcPrice(1500, 'en'), '1,500 JPY');
  });

  /** 渡した通貨表示を使う */
  it('uses the given currency format', () => {
    assert.equal(
      formatPublicEcPrice(1500, 'en', {
        currencyCode: 'JPY',
        currencyDisplay: 'symbol',
      }),
      '￥1,500',
    );
    assert.equal(
      formatPublicEcPrice(1500, 'en', {
        currencyCode: 'JPY',
        currencyDisplay: 'name',
      }),
      '1,500円',
    );
  });

  /** % は末尾の 0 を落とし、金額は通貨設定どおり */
  it('formats a percent offer and an amount offer', () => {
    assert.equal(
      formatPublicEcOfferValue(
        { kind: 'percent', percent: '10.00' },
        'JPY',
        'name',
      ),
      '10%',
    );
    assert.equal(
      formatPublicEcOfferValue(
        { kind: 'percent', percent: '10.50' },
        'JPY',
        'name',
      ),
      '10.5%',
    );
    assert.equal(
      formatPublicEcOfferValue(
        { kind: 'amount', amount: 10000 },
        'JPY',
        'name',
      ),
      '10,000円',
    );
    assert.equal(
      formatPublicEcOfferValue(
        { kind: 'amount', amount: 10000 },
        'JPY',
        'symbol',
      ),
      '￥10,000',
    );
  });

  /** PHP が返した label だけを並べる。無い行は出さない */
  it('lists public offer labels from the API', () => {
    assert.deepEqual(
      publicEcOfferLabels(
        { kind: 'amount', amount: 100, label: '割引100円OFF' },
        { kind: 'amount', amount: 1000, label: '-1,000円' },
      ),
      ['割引100円OFF', '-1,000円'],
    );
    assert.deepEqual(
      publicEcOfferLabels(
        { kind: 'percent', percent: '10.00', label: '[ 割引100円]' },
        { kind: 'amount', amount: 1000, label: '夏割1,000円' },
        0,
      ),
      ['[ 割引100円]'],
    );
    assert.deepEqual(publicEcOfferLabels(null, null), []);
  });
});
