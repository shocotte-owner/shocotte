/**
 * 数量欄の最大数
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { purchaseQuantityMax } from '@/lib/purchaseQuantityMax';

describe('purchaseQuantityMax', () => {
  /** 未設定は在庫数 */
  it('uses stock when the purchase limit is unset', () => {
    assert.equal(purchaseQuantityMax(8, null), 8);
  });

  /** 設定と在庫の小さい方 */
  it('uses the smaller of stock and the purchase limit', () => {
    assert.equal(purchaseQuantityMax(10, 2), 2);
    assert.equal(purchaseQuantityMax(2, 10), 2);
    assert.equal(purchaseQuantityMax(0, 5), 0);
  });
});
