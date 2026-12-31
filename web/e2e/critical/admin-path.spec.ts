import { expect, test } from '@playwright/test';
import {
  clearE2eAdminBasePathCache,
  e2eAdminHref,
  fetchE2eAdminBasePath,
} from '../shared/adminPath';
import { gotoAdmin, loginAsAdmin } from '../shared/auth';

test.describe('管理画面 URL', { tag: '@critical' }, () => {
  test('存在しない第1セグメントは 404 でリダイレクトしない', async ({
    page,
  }) => {
    const res = await page.goto('/not-the-admin-prefix/login', {
      waitUntil: 'domcontentloaded',
    });
    // 管理ログインへ飛ばず、公開の「ページが見つかりません」（HTTP 404・Location なし）
    expect(res?.status()).toBe(404);
    expect(res?.headers()['location']).toBeUndefined();
    await expect(page.locator('#admin-email')).toHaveCount(0);
    await expect(
      page.getByRole('heading', { name: 'ページが見つかりません' }),
    ).toBeVisible();
  });

  test('設定概要に現在のパス付き注記があり設定キー名は出さない', async ({
    page,
  }) => {
    const base = await fetchE2eAdminBasePath(page.request);
    await loginAsAdmin(page);
    await gotoAdmin(page, '/admin/settings');
    const note = page.getByTestId('admin-path-engineer-note');
    await expect(note).toBeVisible();
    await expect(note).toContainText(`/${base}/`);
    await expect(note).toContainText('サーバ設定の変更が必要です');
    expect(await note.innerText()).not.toContain('SHOCOTTE_ADMIN_PATH');
  });
});

test.describe('管理画面 URL（カスタム path）', { tag: '@critical' }, () => {
  test('カスタム path のみ成功し旧 /admin は 404・非リダイレクト @admin-path-secret', async ({
    page,
  }) => {
    clearE2eAdminBasePathCache();
    const base = await fetchE2eAdminBasePath(page.request);
    test.skip(
      base === 'admin',
      'SHOCOTTE_ADMIN_PATH が非 admin のときに実行（make test-e2e の secret 段）',
    );

    const ok = await page.goto(e2eAdminHref('/admin/login', base));
    expect(ok?.status()).toBe(200);
    expect(ok?.headers()['location']).toBeUndefined();
    await expect(page.locator('#admin-email')).toBeVisible();

    const old = await page.goto('/admin/login', {
      waitUntil: 'domcontentloaded',
    });
    expect(old?.status()).toBe(404);
    expect(old?.headers()['location']).toBeUndefined();
  });
});
