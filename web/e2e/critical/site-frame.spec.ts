import { expect, test, type Page } from '@playwright/test';
import {
  becomeGuest,
  gotoAdmin,
  loginAsAdmin,
  loginAsEditor,
  loginAsMember,
} from '../shared/auth';
import { readPublicSiteName } from '../shared/publicSettings';

/** 管理者 FAB ボタン */
function adminFab(page: Page) {
  return page.getByRole('button', { name: '管理者メニュー' });
}

/**
 * 公開サイト frame（管理者 FAB・ヘッダー会員導線）の禁止事項
 */
test.describe('公開: サイト frame（管理者 FAB）', { tag: '@critical' }, () => {
  test('ゲストには管理者 FAB が出ない', async ({ page }) => {
    await becomeGuest(page);
    await page.goto('/');
    await expect(adminFab(page)).toHaveCount(0);
  });

  test('会員ログイン後も管理者 FAB が出ない', async ({ page }) => {
    const siteName = await readPublicSiteName(page);
    await loginAsMember(page);
    // 会員セッション直後のフル reload は稀に abort するため、サイト内遷移でトップへ
    await page.locator('header').getByRole('link', { name: siteName }).click();
    await expect(page).toHaveURL('/');
    await expect(
      page.locator('header').getByTestId('public-member-menu-trigger'),
    ).toBeVisible();
    await expect(adminFab(page)).toHaveCount(0);
  });

  test('管理者は FAB とメニューがあり header/footer に管理リンク無し', async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto('/');

    const fab = adminFab(page);
    await expect(fab).toBeVisible();
    await expect(fab).toHaveText('管');
    await expect(
      page.locator('header').getByRole('link', { name: '管理画面' }),
    ).toHaveCount(0);
    await expect(
      page.locator('footer').getByRole('link', { name: '管理画面' }),
    ).toHaveCount(0);

    await fab.click();
    const menu = page.getByRole('navigation', { name: '管理者メニュー' });
    await expect(menu.getByRole('link', { name: '管理画面' })).toBeVisible();
  });
});

test.describe('管理: 設定権限境界', { tag: '@critical' }, () => {
  test('編集者には設定ナビとテーマ取り込み UI が出ない', async ({ page }) => {
    await loginAsEditor(page);

    await expect(
      page.locator('#admin-sidebar').locator('a[href="/admin/settings"]'),
    ).toHaveCount(0);

    await expect(
      page.locator('#admin-sidebar').locator('a[href="/admin/top"]'),
    ).toBeVisible();

    await gotoAdmin(page, '/admin/top');
    await expect(
      page.getByRole('button', { name: '保存' }).first(),
    ).toBeVisible();

    await gotoAdmin(page, '/admin/settings/theme');
    await expect(page.getByTestId('theme-import-section')).toHaveCount(0);
    await expect(page.getByTestId('theme-import-run')).toHaveCount(0);
  });
});

test.describe(
  '公開: サイト frame（ヘッダー会員導線）',
  { tag: '@critical' },
  () => {
    test('ヘッダーにパスワード忘れリンクが無く、ログイン画面にはある', async ({
      page,
    }) => {
      await becomeGuest(page);
      await page.goto('/');

      const header = page.locator('header');
      await expect(header.locator('a[href*="forgot-password"]')).toHaveCount(0);
      await expect(header.getByText(/パスワードを忘/)).toHaveCount(0);

      await page.goto('/member/login');
      await expect(
        page.getByRole('link', { name: 'パスワードをお忘れですか' }),
      ).toBeVisible();
      await expect(
        page.locator('a[href="/member/forgot-password"]'),
      ).toBeVisible();
    });
  },
);
