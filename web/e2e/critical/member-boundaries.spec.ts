import { expect, test } from '@playwright/test';
import { e2eAdminHref, fetchE2eAdminBasePath } from '../shared/adminPath';
import { loginAsAdmin, loginAsMember } from '../shared/auth';
import { e2eCredentials } from '../shared/credentials';

test.describe('会員: セッション境界', { tag: '@critical' }, () => {
  test('会員セッションでは管理ダッシュボードに入れない', async ({ page }) => {
    await loginAsMember(page, e2eCredentials.member);
    const base = await fetchE2eAdminBasePath(page.request);
    await page
      .goto(e2eAdminHref('/admin/dashboard', base), { waitUntil: 'commit' })
      .catch(() => {
        // リダイレクトで navigation abort することがある
      });
    await expect(page).not.toHaveURL(new RegExp(`/${base}/dashboard/?$`));
    await expect(page.getByTestId('admin-logout')).toHaveCount(0);
  });

  test('管理者セッションでは会員ログインフォームが出ない', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/member/login');
    await expect(
      page.getByRole('heading', { name: '会員機能は利用できません' }),
    ).toBeVisible();
    await expect(page.getByText('管理画面にログイン中です')).toBeVisible();
    await expect(page.locator('#member-email')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'ログイン', exact: true }),
    ).toHaveCount(0);
  });
});
