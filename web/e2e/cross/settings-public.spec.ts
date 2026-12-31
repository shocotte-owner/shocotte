import { expect, test } from '@playwright/test';
import { becomeGuest, loginAsAdmin } from '../shared/auth';
import { clearMailpit, waitForMailTo } from '../shared/mailpit';
import {
  registerMemberAndReceivePasswordResetMail,
  registerMemberViaUi,
} from '../shared/memberRegister';
import {
  captureAdminSettingsSnapshot,
  openAdminSettingsPage,
  patchAdminSettings,
  saveSettings,
  setContactFormConfirmationEmail,
  useAdminSettingsSnapshot,
} from '../shared/settings';

test.describe('設定→公開・会員への反映', { tag: '@cross' }, () => {
  const settings = useAdminSettingsSnapshot(test);

  test('会員機能 OFF で公開導線が消え認証 URL 直叩きが案内になる', async ({
    page,
  }) => {
    // 設定保存 UI は Feature。ここでは公開側の拒否を固定する
    await patchAdminSettings(page, { memberEnabled: '0' });
    await becomeGuest(page);

    await page.goto('/');
    const header = page.locator('header');
    await expect(
      header.getByRole('link', { name: 'ログイン', exact: true }),
    ).toHaveCount(0);
    await expect(
      header.getByRole('link', { name: '会員登録', exact: true }),
    ).toHaveCount(0);

    for (const path of [
      '/member/register',
      '/member/login',
      '/member/forgot-password',
    ]) {
      await page.goto(path);
      await expect(
        page.getByText('会員機能は現在ご利用いただけません'),
      ).toBeVisible({ timeout: 15_000 });
    }
  });

  test('会員ログインだけ OFF にするとログイン導線だけ消え直叩きでもフォームが出ない', async ({
    page,
  }) => {
    await patchAdminSettings(page, {
      memberEnabled: '1',
      memberLoginEnabled: '0',
      memberRegistrationEnabled: '1',
    });
    await becomeGuest(page);

    await page.goto('/');
    const header = page.locator('header');
    await expect(
      header.getByRole('link', { name: 'ログイン', exact: true }),
    ).toHaveCount(0);
    await expect(
      header.getByRole('link', { name: '会員登録', exact: true }),
    ).toBeVisible();

    await page.goto('/member/login');
    await expect(
      page.getByText('現在ログインはご利用いただけません'),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#member-email')).toHaveCount(0);

    await page.goto('/member/forgot-password');
    await expect(
      page.getByText('現在ログインはご利用いただけません'),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#forgot-email')).toHaveCount(0);
  });

  test('会員登録だけ OFF にすると登録導線だけ消える', async ({ page }) => {
    await patchAdminSettings(page, {
      memberEnabled: '1',
      memberRegistrationEnabled: '0',
      memberLoginEnabled: '1',
    });
    await becomeGuest(page);

    await page.goto('/');
    const header = page.locator('header');
    await expect(
      header.getByRole('link', { name: '会員登録', exact: true }),
    ).toHaveCount(0);
    await expect(
      header.getByRole('link', { name: 'ログイン', exact: true }),
    ).toBeVisible();
  });

  test('会員確認メール件名設定が Mailpit に反映される', async ({ page }) => {
    const stamp = Date.now();
    const subject = `E2E-VERIFY-${stamp}`;
    const email = `e2e-verify-${stamp}@example.com`;
    const priorSubject = settings.getSnapshot()?.memberVerifyEmailSubject ?? '';

    await openAdminSettingsPage(page, '/admin/settings/mail');
    await expect(page.locator('#mail-verify-subject')).toHaveValue(
      priorSubject,
    );
    await page.locator('#mail-verify-subject').fill(subject);
    await expect(page.locator('#mail-verify-subject')).toHaveValue(subject);
    await saveSettings(page);
    const saved = await captureAdminSettingsSnapshot(page);
    expect(saved.memberVerifyEmailSubject).toBe(subject);
    await becomeGuest(page);

    await clearMailpit();
    await registerMemberViaUi(page, email, 'password1', 'メールアドレスの確認');

    const mail = await waitForMailTo(email);
    expect(mail.Subject).toBe(subject);
  });

  test('フォーム確認メール件名設定が Mailpit に反映される', async ({
    page,
  }) => {
    const stamp = Date.now();
    const subject = `E2E-FORM-${stamp}`;
    const email = `e2e-form-mail-${stamp}@example.com`;

    try {
      await setContactFormConfirmationEmail(page, true);
      await openAdminSettingsPage(page, '/admin/settings/mail');
      await page.locator('#mail-form-subject').fill(subject);
      await expect(page.locator('#mail-form-subject')).toHaveValue(subject);
      await saveSettings(page);
      await becomeGuest(page);

      await clearMailpit();
      await page.goto('/contact');
      await page.locator('#field-name').fill(`公開フォーム${stamp}`);
      await page.locator('#field-email').fill(email);
      await page.locator('#field-message').fill('公開サイトからの送信');
      await page.getByRole('checkbox', { name: '検索エンジン' }).check();
      await page.getByRole('button', { name: '送信' }).click();
      await expect(page.getByText('トップへ戻る')).toBeVisible({
        timeout: 15_000,
      });

      const mail = await waitForMailTo(email);
      expect(mail.Subject).toBe(subject);
    } finally {
      await loginAsAdmin(page);
      await setContactFormConfirmationEmail(page, false);
    }
  });

  test('パスワード再設定メール CTA 文言設定が Mailpit に反映される', async ({
    page,
  }) => {
    const stamp = Date.now();
    const actionLabel = `E2E-PW-CTA-${stamp}`;
    const email = `e2e-pw-cta-${stamp}@example.com`;
    const priorAction =
      settings.getSnapshot()?.memberPasswordResetEmailActionLabel ?? '';

    await openAdminSettingsPage(page, '/admin/settings/mail');
    await expect(page.locator('#mail-pw-action')).toHaveValue(priorAction);
    await page.locator('#mail-pw-action').fill(actionLabel);
    await expect(page.locator('#mail-pw-action')).toHaveValue(actionLabel);
    await saveSettings(page);
    const saved = await captureAdminSettingsSnapshot(page);
    expect(saved.memberPasswordResetEmailActionLabel).toBe(actionLabel);
    await becomeGuest(page);

    const mail = await registerMemberAndReceivePasswordResetMail(page, email);
    expect(`${mail.Text}\n${mail.HTML}`).toContain(actionLabel);
  });
});
