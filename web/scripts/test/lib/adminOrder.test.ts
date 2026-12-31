import { moveAdminOrder } from '@/lib/adminOrder';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/adminOrder', () => {
  /** 1件移動 */
  it('moves an item up and down by one', () => {
    assert.deepEqual(moveAdminOrder([1, 2, 3], 2, 'up', 10), {
      orderedIds: [2, 1, 3],
      page: 1,
    });
    assert.deepEqual(moveAdminOrder([1, 2, 3], 2, 'down', 10), {
      orderedIds: [1, 3, 2],
      page: 1,
    });
  });

  /** 先頭・末尾移動 */
  it('moves an item to the first and last position', () => {
    assert.deepEqual(moveAdminOrder([1, 2, 3], 2, 'first', 10), {
      orderedIds: [2, 1, 3],
      page: 1,
    });
    assert.deepEqual(moveAdminOrder([1, 2, 3], 2, 'last', 10), {
      orderedIds: [1, 3, 2],
      page: 1,
    });
  });

  /** ページ境界移動 */
  it('returns the destination page across a page boundary', () => {
    const ids = Array.from({ length: 21 }, (_, index) => index + 1);

    assert.equal(moveAdminOrder(ids, 11, 'up', 10)?.page, 1);
    assert.equal(moveAdminOrder(ids, 10, 'down', 10)?.page, 2);
    assert.equal(moveAdminOrder(ids, 1, 'last', 10)?.page, 3);
  });

  /** 移動不可 */
  it('does not move an unknown item or beyond either edge', () => {
    assert.equal(moveAdminOrder([1, 2, 3], 9, 'up', 10), null);
    assert.equal(moveAdminOrder([1, 2, 3], 1, 'up', 10), null);
    assert.equal(moveAdminOrder([1, 2, 3], 3, 'down', 10), null);
  });
});
