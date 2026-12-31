import { expect, test } from '@playwright/test';
import { fetchE2eAdminBasePath } from '../shared/adminPath';
import { gotoAdmin, loginAsAdmin, logoutAdmin } from '../shared/auth';
import { e2eCredentials } from '../shared/credentials';

test.describe('管理: 認証', { tag: '@smoke' }, () => {
  test('誤った資格情報ではログインできない', async ({ page }) => {
    const base = await fetchE2eAdminBasePath(page.request);
    await gotoAdmin(page, '/admin/login');
    await page.locator('#admin-email').fill(e2eCredentials.admin.email);
    await page.locator('#admin-password').fill('wrong-password');
    await page.getByRole('button', { name: 'ログイン' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/${base}/login`));
  });

  test('未認証でダッシュボードに入るとログインへ戻る', async ({ page }) => {
    const base = await fetchE2eAdminBasePath(page.request);
    await gotoAdmin(page, '/admin/dashboard');
    await expect(page).toHaveURL(new RegExp(`/${base}/login`));
  });

  test('ログアウトできる', async ({ page }) => {
    const base = await fetchE2eAdminBasePath(page.request);
    await loginAsAdmin(page);
    await logoutAdmin(page);
    await gotoAdmin(page, '/admin/dashboard');
    await expect(page).toHaveURL(new RegExp(`/${base}/login`));
  });
});
