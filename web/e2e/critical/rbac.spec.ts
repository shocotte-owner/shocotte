import { expect, test } from '@playwright/test';
import { e2eAdminHref, fetchE2eAdminBasePath } from '../shared/adminPath';
import { loginAsAdmin } from '../shared/auth';

test.describe('管理: RBAC', { tag: '@critical' }, () => {
  test('standard では rbac 画面は 404', async ({ page, request }) => {
    const res = await request.get('/api/public/modules');
    const body = (await res.json()) as { modules: string[] };
    if (body.modules.includes('rbac')) {
      test.skip(true, 'rbac モジュール有効時は本ケース対象外');
    }

    await loginAsAdmin(page);
    const base = await fetchE2eAdminBasePath(page.request);
    const pageRes = await page.goto(e2eAdminHref('/admin/rbac', base));
    expect(pageRes?.status()).toBe(404);
  });
});
