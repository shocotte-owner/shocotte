import { expect, type Page } from '@playwright/test';
import { becomeGuest } from './auth';
import { clearMailpit, waitForMailTo, type MailpitMessage } from './mailpit';

/** 登録後に許容する見出し（マイページまたはメール確認） */
const DEFAULT_REGISTER_HEADING = /マイページ|メールアドレスの確認/;

/**
 * 公開 UI から会員登録する（規約チェックがあれば付ける）
 */
export async function registerMemberViaUi(
  page: Page,
  email: string,
  password = 'password1',
  successHeading: string | RegExp = DEFAULT_REGISTER_HEADING,
): Promise<void> {
  await page.goto('/member/register');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(password);
  const privacy = page.locator('input[type="checkbox"]').nth(0);
  const terms = page.locator('input[type="checkbox"]').nth(1);
  if (await privacy.count()) {
    await privacy.check();
  }
  if (await terms.count()) {
    await terms.check();
  }
  await page.getByRole('button', { name: '登録する' }).click();
  await expect(page.getByRole('heading', { name: successHeading })).toBeVisible(
    { timeout: 20_000 },
  );
}

/**
 * パスワード再設定を依頼し、送信完了画面まで進む
 */
export async function requestPasswordResetViaUi(
  page: Page,
  email: string,
): Promise<void> {
  await page.goto('/member/forgot-password');
  await page.locator('#forgot-email').fill(email);
  await page.getByRole('button', { name: '送信' }).click();
  await expect(
    page.getByRole('heading', { name: 'メールを送信しました' }),
  ).toBeVisible({ timeout: 15_000 });
}

/**
 * 一意会員を登録し、ゲストに戻してからパスワード再設定メールを受け取る
 * （件名・CTA など Mailpit アサーション用）
 */
export async function registerMemberAndReceivePasswordResetMail(
  page: Page,
  email: string,
  password = 'password1',
): Promise<MailpitMessage> {
  await registerMemberViaUi(page, email, password);
  await becomeGuest(page);
  await clearMailpit();
  await requestPasswordResetViaUi(page, email);

  return waitForMailTo(email);
}
