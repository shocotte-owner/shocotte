import {
  canCancelEcOrderByAdmin,
  nextEcOrderStatuses,
  type EcOrderStatus,
} from '@/modules/ec/ecOrderStatus';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('nextEcOrderStatuses', () => {
  /** 順送りのみ許可し、スキップ・逆・cancelled は次状態に出さない */
  it('allows only the forward happy-path step', () => {
    const expected: Record<EcOrderStatus, EcOrderStatus[]> = {
      pending_payment: ['paid'],
      paid: ['preparing'],
      preparing: ['shipped'],
      shipped: ['received'],
      received: [],
      cancelled: [],
    };

    for (const status of Object.keys(expected) as EcOrderStatus[]) {
      assert.deepEqual(nextEcOrderStatuses(status), expected[status]);
    }
  });
});

describe('canCancelEcOrderByAdmin', () => {
  /** 管理キャンセルは未入金のみ。paid 以降と cancelled は出さない */
  it('is true only for pending_payment', () => {
    assert.equal(canCancelEcOrderByAdmin('pending_payment'), true);
    assert.equal(canCancelEcOrderByAdmin('paid'), false);
    assert.equal(canCancelEcOrderByAdmin('preparing'), false);
    assert.equal(canCancelEcOrderByAdmin('shipped'), false);
    assert.equal(canCancelEcOrderByAdmin('received'), false);
    assert.equal(canCancelEcOrderByAdmin('cancelled'), false);
  });
});
