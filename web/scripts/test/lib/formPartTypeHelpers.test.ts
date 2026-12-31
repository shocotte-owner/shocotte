import { shiftAddedIndicesAfterRemove } from '@/components/admin/form-parts/formPartTypeHelpers';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('shiftAddedIndicesAfterRemove', () => {
  /** 削除位置より前のインデックスは動かさない */
  it('keeps indices before the removed one', () => {
    const next = shiftAddedIndicesAfterRemove(new Set([0]), 2);

    assert.deepEqual([...next], [0]);
  });

  /** 削除したインデックス自体は落とす（繰り下げない） */
  it('drops the removed index instead of shifting it', () => {
    const next = shiftAddedIndicesAfterRemove(new Set([1]), 1);

    assert.equal(next.size, 0);
    assert.equal(next.has(0), false);
    assert.equal(next.has(1), false);
  });

  /** 削除位置より後ろだけ 1 つ繰り下げる */
  it('decrements only indices after the removed one', () => {
    const next = shiftAddedIndicesAfterRemove(new Set([0, 1, 3]), 1);

    assert.deepEqual(
      [...next].sort((a, b) => a - b),
      [0, 2],
    );
  });
});
