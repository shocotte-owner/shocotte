import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { publicEcCartItemCount } from '@/lib/ecCartItemCount';

describe('publicEcCartItemCount', () => {
  /** 行が無いときは 0 */
  it('is zero when the cart has no lines', () => {
    assert.equal(publicEcCartItemCount([]), 0);
  });

  /** 各行の数量を足す */
  it('sums line quantities', () => {
    assert.equal(publicEcCartItemCount([{ quantity: 1 }, { quantity: 2 }]), 3);
  });
});
