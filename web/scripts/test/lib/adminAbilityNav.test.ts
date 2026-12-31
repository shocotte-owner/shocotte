import { SETTINGS_ADMIN_LINKS } from '@/components/admin/settingsAdminLinks';
import { USERS_ADMIN_LINKS } from '@/components/admin/usersAdminLinks';
import { visibleAdminLinks } from '@/lib/adminAbilityNav';
import { EC_ADMIN_LINKS } from '@/modules/ec/ecAdminLinks';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * 残ったリンクの href
 *
 * @param links 候補
 */
function hrefs(links: readonly { href: string }[]): string[] {
  return links.map((link) => link.href);
}

describe('visibleAdminLinks', () => {
  /** カタログ権限だけでは設定・メール・注文・レポートを出さない */
  it('hides ec settings mail orders and reports when only catalog is granted', () => {
    const visible = hrefs(
      visibleAdminLinks(EC_ADMIN_LINKS, ['ec.catalog.manage']),
    );

    assert.deepEqual(visible, ['/admin/ec', '/admin/ec/products']);
  });

  /** 一覧権限だけでは新規作成リンクを出さない */
  it('hides user create when users.manage is granted without users.create', () => {
    const visible = hrefs(
      visibleAdminLinks(USERS_ADMIN_LINKS, ['users.manage']),
    );

    assert.equal(visible.includes('/admin/users/new'), false);
    assert.equal(visible.includes('/admin/users/backend'), true);
    assert.equal(visible.includes('/admin/users/customers'), true);
  });

  /** 設定権限が無いときは設定リンクを全部落とす */
  it('hides every settings link without settings.manage', () => {
    const visible = visibleAdminLinks(SETTINGS_ADMIN_LINKS, []);

    assert.equal(visible.length, 0);
  });
});
