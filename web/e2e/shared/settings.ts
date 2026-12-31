import { flattenSettingValueToPrimaryLocale } from '@/lib/flattenSettingLocaleMaps';
import { expect, test as playwrightTest, type Page } from '@playwright/test';
import { gotoAdmin, loginAsAdmin } from './auth';

/** 管理設定 1 件（API 行） */
type AdminSettingRow = {
  key: string;
  value: string | null;
};

/** 設定スナップショット（key → value）— テスト隔離用 */
export type AdminSettingsSnapshot = Record<string, string | null>;

/**
 * 公開多言語 OFF 時は locale マップを主言語へ落とす（復元 PUT の 422 防止）
 */
function normalizeAdminSettingsSnapshotForRestore(
  snapshot: AdminSettingsSnapshot,
): AdminSettingsSnapshot {
  const i18nEnabled = snapshot.publicI18nEnabled === '1';
  if (i18nEnabled) {
    return snapshot;
  }

  const primary = snapshot.publicPrimaryLocale?.trim() || 'ja';
  const normalized: AdminSettingsSnapshot = { ...snapshot };

  for (const [key, raw] of Object.entries(normalized)) {
    if (raw === null || raw === undefined) {
      continue;
    }

    normalized[key] = flattenSettingValueToPrimaryLocale(raw, primary);
  }

  return normalized;
}

/**
 * 設定画面で保存し、PUT 成功とフラッシュを待つ
 * （直前の「保存しました」フラッシュが残っていると click 直後に誤判定するため、応答を正とする）
 */
export async function saveSettings(page: Page): Promise<void> {
  const saveResponse = page.waitForResponse(
    (res) =>
      res.request().method() === 'PUT' &&
      res.url().includes('/api/admin/settings') &&
      res.ok(),
    { timeout: 15_000 },
  );
  await page.getByRole('button', { name: '保存' }).first().click();
  await saveResponse;
  await expect(page.getByText('保存しました')).toBeVisible({ timeout: 15_000 });
}

/**
 * 設定フォームの読み込み完了を待つ（AdminLoading が消えて保存ボタンが出る）
 */
export async function waitForSettingsForm(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: '保存' }).first()).toBeVisible({
    timeout: 15_000,
  });
}

/**
 * セレクトを選び、React 制御値が反映されるまで待つ
 */
export async function selectSettingValue(
  page: Page,
  selector: string,
  value: string,
): Promise<void> {
  const select = page.locator(selector);
  await expect(select).toBeVisible();
  await select.selectOption(value);
  await expect(select).toHaveValue(value);
}

/**
 * 設定画面の初期 GET が終わるまで待つ
 */
export async function waitForAdminSettingsLoaded(page: Page): Promise<void> {
  await page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/admin/settings') &&
      res.ok(),
    { timeout: 15_000 },
  );
}

/**
 * 管理設定画面を開き、GET 完了＋フォーム表示まで待つ
 */
export async function openAdminSettingsPage(
  page: Page,
  path: string,
): Promise<void> {
  const settingsLoaded = waitForAdminSettingsLoaded(page);
  await gotoAdmin(page, path);
  await settingsLoaded;
  await waitForSettingsForm(page);
}

/**
 * 管理設定の一部キーを API で更新する
 */
export async function patchAdminSettings(
  page: Page,
  settings: Record<string, string | null>,
): Promise<void> {
  const res = await page.request.put('/api/admin/settings', {
    headers: await adminApiHeaders(page),
    data: { settings },
  });
  if (!res.ok()) {
    throw new Error(
      `PUT /api/admin/settings → ${res.status()}: ${await res.text()}`,
    );
  }
}

/**
 * スナップショット上のトップレベル通常リンク件数（空・不正は UI 既定の 1 件）
 */
export function topLevelNavLinkCount(
  navJson: string | null | undefined,
): number {
  if (!navJson?.trim()) {
    return 1;
  }

  try {
    const parsed: unknown = JSON.parse(navJson);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return 1;
    }

    return parsed.filter((entry) => {
      if (!entry || typeof entry !== 'object') {
        return false;
      }
      const type =
        'type' in entry && typeof entry.type === 'string' ? entry.type : 'link';
      return type !== 'dropdown';
    }).length;
  } catch {
    return 1;
  }
}

/** 管理 API 呼び出し用ヘッダ（CSRF + Accept） */
export async function adminApiHeaders(
  page: Page,
): Promise<Record<string, string>> {
  await page.request.get('/sanctum/csrf-cookie');
  const xsrf = (await page.context().cookies()).find(
    (c) => c.name === 'XSRF-TOKEN',
  )?.value;

  return {
    Accept: 'application/json',
    'X-XSRF-TOKEN': xsrf ? decodeURIComponent(xsrf) : '',
  };
}

/**
 * 現在の管理設定をスナップショットする（運用データをデモへ潰さないための退避用）
 */
export async function captureAdminSettingsSnapshot(
  page: Page,
): Promise<AdminSettingsSnapshot> {
  const res = await page.request.get('/api/admin/settings', {
    headers: await adminApiHeaders(page),
  });
  expect(res.ok(), `GET /api/admin/settings → ${res.status()}`).toBeTruthy();
  const rows = (await res.json()) as AdminSettingRow[];

  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

/**
 * スナップショットどおりに設定を戻す（サイト名・ナビ・テーマ等を含む全キー）
 */
export async function restoreAdminSettingsSnapshot(
  page: Page,
  snapshot: AdminSettingsSnapshot,
): Promise<void> {
  const normalized = normalizeAdminSettingsSnapshotForRestore(snapshot);
  const res = await page.request.put('/api/admin/settings', {
    headers: await adminApiHeaders(page),
    data: { settings: normalized },
  });
  if (!res.ok()) {
    throw new Error(
      `PUT /api/admin/settings → ${res.status()}: ${await res.text()}`,
    );
  }
}

/**
 * 各テスト前後で設定スナップショットを撮って戻す（describe 内で 1 回呼ぶ）
 */
export function useAdminSettingsSnapshot(test: typeof playwrightTest): {
  getSnapshot: () => AdminSettingsSnapshot | null;
} {
  let settingsSnapshot: AdminSettingsSnapshot | null = null;

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    settingsSnapshot = await captureAdminSettingsSnapshot(page);
  });

  test.afterEach(async ({ page }) => {
    if (settingsSnapshot === null) {
      return;
    }
    const snap = settingsSnapshot;
    settingsSnapshot = null;
    await loginAsAdmin(page);
    await restoreAdminSettingsSnapshot(page, snap);
  });

  return {
    getSnapshot: () => settingsSnapshot,
  };
}

/**
 * 会員機能・ログイン・登録フラグをデモ既定（すべて ON）に戻す
 * （スナップショット復元が使えない断片テスト用。公開ナビ等は触らない）
 */
export async function restoreDemoMemberAccessSettings(
  page: Page,
): Promise<void> {
  await gotoAdmin(page, '/admin/settings/member');
  await waitForSettingsForm(page);
  await selectSettingValue(page, '#member-enabled', '1');
  await expect(page.locator('#member-registration-enabled')).toBeEnabled();
  await expect(page.locator('#member-login-enabled')).toBeEnabled();
  await selectSettingValue(page, '#member-registration-enabled', '1');
  await selectSettingValue(page, '#member-login-enabled', '1');
  await saveSettings(page);
  await waitForSettingsForm(page);
  await expect(page.locator('#member-enabled')).toHaveValue('1');
  await expect(page.locator('#member-login-enabled')).toHaveValue('1');
  await expect(page.locator('#member-registration-enabled')).toHaveValue('1');
}

/**
 * お問い合わせ（contact）の送信者確認メールを ON/OFF する
 */
export async function setContactFormConfirmationEmail(
  page: Page,
  enabled: boolean,
): Promise<void> {
  await gotoAdmin(page, '/admin/pages');
  await page
    .getByRole('row')
    .filter({ hasText: 'contact' })
    .getByRole('link', { name: '編集' })
    .click();
  await expect(page).toHaveURL(/\/admin\/pages\/\d+/);
  const toggle = page.getByRole('checkbox', {
    name: '送信者へ確認メールを送る',
  });
  await expect(toggle).toBeVisible({ timeout: 15_000 });
  if (enabled) {
    await toggle.check();
    await expect(page.locator('#confirmation-email-field')).toBeVisible();
    await page.locator('#confirmation-email-field').selectOption('email');
    await expect(page.locator('#confirmation-email-field')).toHaveValue(
      'email',
    );
  } else {
    await toggle.uncheck();
  }
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page).toHaveURL(/\/admin\/pages$/, { timeout: 15_000 });
}
