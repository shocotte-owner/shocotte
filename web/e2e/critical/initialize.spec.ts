import { expect, test } from '@playwright/test';
import { gotoAdmin, loginAsAdmin } from '../shared/auth';

/**
 * 管理: サイト初期化 UI 境界
 *
 * E2E は APP_ENV=e2e の SQLite + storage/e2e で実行するため、開発 DB には影響しない。
 * API 契約（422/403/成功パス）は SiteInitializeTest（Feature）で固定する。
 */
test.describe(
  '管理: サイト初期化',
  { tag: ['@critical', '@db-destructive'] },
  () => {
    test.describe.configure({ timeout: 180_000 });

    test('未確認チェックでは実行ボタンが押せない', async ({ page }) => {
      await loginAsAdmin(page);
      await gotoAdmin(page, '/admin/settings/initialize');
      await expect(
        page.getByRole('heading', { name: 'サイト初期化' }).first(),
      ).toBeVisible();

      const submit = page.getByRole('button', { name: 'サイトを初期化する' });
      await expect(submit).toBeDisabled();

      await page
        .getByRole('checkbox', {
          name: '上記を理解し、サイトを初期化することに同意します',
        })
        .check();
      await expect(submit).toBeEnabled();
    });

    test('実行中の二重送信を防ぐ（ボタン disabled）', async ({ page }) => {
      await loginAsAdmin(page);
      await gotoAdmin(page, '/admin/settings/initialize');
      await page
        .getByRole('checkbox', {
          name: '上記を理解し、サイトを初期化することに同意します',
        })
        .check();
      await page
        .getByRole('checkbox', {
          name: '初期化前に現在のデータのバックアップ（zip）を作成する',
        })
        .uncheck();

      page.once('dialog', (dialog) => dialog.accept());

      const submit = page.getByRole('button', { name: 'サイトを初期化する' });
      await submit.click();
      await expect(
        page.getByRole('button', { name: /サイトを初期化する|初期化中/ }),
      ).toBeDisabled();
      await expect(page).toHaveURL(/\/admin\/login/, { timeout: 120_000 });
    });
  },
);
