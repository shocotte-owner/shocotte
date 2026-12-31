import { expect, type Page } from '@playwright/test';
import {
  adminGotoPath,
  e2eAdminHref,
  fetchE2eAdminBasePath,
} from './adminPath';
import { e2eCredentials } from './credentials';

/**
 * 管理画面にログインする
 */
export async function loginAsAdmin(
  page: Page,
  credentials: { email: string; password: string } = e2eCredentials.admin,
): Promise<void> {
  const base = await fetchE2eAdminBasePath(page.request);
  await page.goto(e2eAdminHref('/admin/login', base));
  await page.locator('#admin-email').fill(credentials.email);
  await page.locator('#admin-password').fill(credentials.password);
  await page.getByRole('button', { name: 'ログイン' }).click();
  await expect(page).toHaveURL(new RegExp(`/${base}/dashboard(?:\\?|#|$)`));
}

/**
 * 管理画面からログアウトする
 */
export async function logoutAdmin(page: Page): Promise<void> {
  const base = await fetchE2eAdminBasePath(page.request);
  await page.getByTestId('admin-logout').click();
  await expect(page).toHaveURL(new RegExp(`/${base}/login(?:\\?|#|$)`));
}

/**
 * 編集者として管理画面にログインする
 */
export async function loginAsEditor(
  page: Page,
  credentials: { email: string; password: string } = e2eCredentials.editor,
): Promise<void> {
  const base = await fetchE2eAdminBasePath(page.request);
  await page.goto(e2eAdminHref('/admin/login', base));
  await page.locator('#admin-email').fill(credentials.email);
  await page.locator('#admin-password').fill(credentials.password);
  await page.getByRole('button', { name: 'ログイン' }).click();
  await expect(page).toHaveURL(new RegExp(`/${base}/dashboard(?:\\?|#|$)`));
}

/**
 * 公開ヘッダの会員メニューを開く
 *
 * @param page Playwright page
 */
export async function openPublicMemberMenu(page: Page): Promise<void> {
  const trigger = page.getByTestId('public-member-menu-trigger');
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  const menu = page.getByTestId('public-member-menu');
  if ((await menu.count()) > 0) {
    return;
  }
  await trigger.click();
  // journal 等で overflow により visible 判定が落ちるため attached で待つ
  await expect(menu).toBeAttached({ timeout: 15_000 });
}

/**
 * 公開サイトのヘッダーからログアウトしゲストになる
 */
export async function becomeGuest(page: Page): Promise<void> {
  const base = await fetchE2eAdminBasePath(page.request);
  await page
    .goto(e2eAdminHref('/admin/dashboard', base), {
      waitUntil: 'domcontentloaded',
    })
    .catch(() => undefined);

  if ((await page.getByTestId('admin-logout').count()) > 0) {
    await logoutAdmin(page);
    await page.goto('/');
    return;
  }

  await page.goto('/');
  const trigger = page.getByTestId('public-member-menu-trigger');
  if ((await trigger.count()) === 0) {
    return;
  }
  await openPublicMemberMenu(page);
  await page
    .getByRole('button', { name: /ログアウト|Sign out/ })
    .click({ force: true });
  await expect(trigger).toHaveCount(0, {
    timeout: 15_000,
  });
}

/**
 * 会員としてログインする
 */
export async function loginAsMember(
  page: Page,
  credentials: { email: string; password: string } = e2eCredentials.member,
): Promise<void> {
  await page.goto('/member/login?redirect=/member/account');
  await expect(page.locator('#member-email')).toBeVisible({ timeout: 15_000 });
  await page.locator('#member-email').fill(credentials.email);
  await page.locator('#member-password').fill(credentials.password);
  await page.getByRole('button', { name: 'ログイン' }).click();
  await expect(page).toHaveURL(/\/member\/account/);
  await expect(page.getByRole('heading', { name: 'マイページ' })).toBeVisible({
    timeout: 15_000,
  });
}

/**
 * 公開ヘッダーから会員ログアウトする
 */
export async function logoutMember(page: Page): Promise<void> {
  await page.goto('/');
  await openPublicMemberMenu(page);
  await page
    .getByRole('button', { name: /ログアウト|Sign out/ })
    .click({ force: true });
  await expect(page.getByRole('link', { name: 'ログイン' })).toBeVisible();
}

/**
 * 管理画面のパスへ遷移する（ベースパスを解決）
 *
 * @param page Playwright page
 * @param path `/admin/...` 正規形
 */
export async function gotoAdmin(page: Page, path: string): Promise<void> {
  await page.goto(await adminGotoPath(page, path));
}
