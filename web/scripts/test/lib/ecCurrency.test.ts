import {
  formatEcCurrencyAmount,
  formatEcCurrencyPreview,
} from '@/lib/ecCurrency';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/ecCurrency', () => {
  /** 未設定は末尾の通貨コード。画面言語では変わらない */
  it('appends the currency code when display is unset', () => {
    assert.equal(formatEcCurrencyAmount(1500, 'JPY', null), '1,500 JPY');
    assert.equal(formatEcCurrencyAmount(1500, 'usd', null), '1,500 USD');
  });

  /** 名称は後ろ。JPY は円のまま */
  it('places the currency name after the amount', () => {
    assert.equal(formatEcCurrencyAmount(1500, 'JPY', 'name'), '1,500円');
    assert.equal(
      formatEcCurrencyAmount(1500, 'USD', 'name'),
      '1,500 US dollars',
    );
  });

  /** 管理ラベルの見本は金額を ***** にする */
  it('shows the display form with asterisks', () => {
    assert.equal(formatEcCurrencyPreview('JPY', 'name'), '*****円');
    assert.equal(formatEcCurrencyPreview('JPY', 'symbol'), '￥*****');
    assert.equal(formatEcCurrencyPreview('USD', 'symbol'), '$*****');
    assert.equal(formatEcCurrencyPreview('JPY', null), '***** JPY');
  });

  /** 記号は前。通貨ごとの前後表は持たない */
  it('places the currency symbol before the amount', () => {
    assert.equal(formatEcCurrencyAmount(1500, 'JPY', 'symbol'), '￥1,500');
    assert.equal(formatEcCurrencyAmount(1500, 'USD', 'symbol'), '$1,500');
  });
});
