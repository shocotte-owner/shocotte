import { isAdminNavActive } from '@/components/admin/adminNav';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('isAdminNavActive', () => {
  /** 設定の子パスでは親だけがナビにあるとき親をカレントにする */
  it('keeps a parent href active for child paths when no sibling href exists', () => {
    assert.equal(
      isAdminNavActive('/admin/settings/general', '/admin/settings'),
      true,
    );
  });

  /** ネストした兄弟 href があるときは長い方だけカレント */
  it('activates only the longer sibling href when both are in the nav', () => {
    const hrefs = ['/admin/settings', '/admin/settings/general'];

    assert.equal(
      isAdminNavActive('/admin/settings/general', '/admin/settings', hrefs),
      false,
    );
    assert.equal(
      isAdminNavActive(
        '/admin/settings/general',
        '/admin/settings/general',
        hrefs,
      ),
      true,
    );
    assert.equal(
      isAdminNavActive('/admin/settings', '/admin/settings', hrefs),
      true,
    );
  });
});
