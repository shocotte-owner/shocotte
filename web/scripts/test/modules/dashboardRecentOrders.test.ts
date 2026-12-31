import {
  canViewDashboardRecentOrders,
  takeDashboardRecentOrders,
} from '@/modules/ec/dashboardRecentOrders';
import type { EcOrderSummary } from '@/modules/ec/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * テスト用注文行
 *
 * @param id 注文 id
 */
function sampleOrder(id: number): EcOrderSummary {
  return {
    id,
    orderNumber: `ORD-${id}`,
    userId: null,
    userName: null,
    status: 'pending_payment',
    statusDetail: null,
    contactEmail: 'buyer@example.com',
    contactName: null,
    currencyCode: 'JPY',
    totalAmount: 1000,
    createdAt: null,
  };
}

describe('dashboardRecentOrders', () => {
  /** 注文権限が無ければ出さない */
  it('hides section without ec.orders.manage', () => {
    assert.equal(canViewDashboardRecentOrders(['ec.catalog.manage']), false);
    assert.equal(canViewDashboardRecentOrders(['ec.orders.manage']), true);
  });

  /** 先頭 5 件までに切る */
  it('takes at most five recent orders', () => {
    const rows = [1, 2, 3, 4, 5, 6].map(sampleOrder);
    const taken = takeDashboardRecentOrders(rows);

    assert.equal(taken.length, 5);
    assert.equal(taken[0]?.id, 1);
    assert.equal(taken[4]?.id, 5);
  });
});
