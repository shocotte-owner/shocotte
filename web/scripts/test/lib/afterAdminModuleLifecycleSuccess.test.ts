import { afterAdminModuleLifecycleSuccess } from '@/lib/afterAdminModuleLifecycleSuccess';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('afterAdminModuleLifecycleSuccess', () => {
  /** refresh 不要なら辞書も layout も触らない */
  it('skips reload and shell refresh when refreshAdminShell is false', async () => {
    let reloadCount = 0;
    let refreshCount = 0;

    await afterAdminModuleLifecycleSuccess({
      refreshAdminShell: false,
      reloadTranslations: async () => {
        reloadCount += 1;
      },
      refreshShell: () => {
        refreshCount += 1;
      },
    });

    assert.equal(reloadCount, 0);
    assert.equal(refreshCount, 0);
  });

  /** nav 再合成前に辞書を取り直す（生キー表示の否定） */
  it('reloads translations before shell refresh when refreshAdminShell is true', async () => {
    const order: string[] = [];

    await afterAdminModuleLifecycleSuccess({
      refreshAdminShell: true,
      reloadTranslations: async () => {
        order.push('reload');
      },
      refreshShell: () => {
        order.push('refresh');
      },
    });

    assert.deepEqual(order, ['reload', 'refresh']);
  });
});
