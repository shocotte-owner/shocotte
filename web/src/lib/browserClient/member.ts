import type { AuthUser } from '../types';
import { apiGet, apiMutate } from './http';

/** 会員プロフィール取得 */
export function getMemberProfile(): Promise<AuthUser> {
  return apiGet<AuthUser>('/member/profile');
}

/** 会員プロフィール更新 */
export function updateMemberProfile(payload: {
  name: string | null;
  email: string;
}): Promise<AuthUser> {
  return apiMutate<AuthUser>(
    'PUT',
    '/member/profile',
    payload,
  ) as Promise<AuthUser>;
}

/** 会員パスワード変更 */
export async function updateMemberPassword(payload: {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
}): Promise<void> {
  await apiMutate('PUT', '/member/password', payload);
}

/** 会員退会 */
export async function memberWithdraw(): Promise<void> {
  await apiMutate('POST', '/member/withdraw');
}

/** 会員ログイン履歴 1 件（Wire camelCase。接続元 IP は会員 API には含めない） */
export type MemberLoginHistoryEvent = {
  loggedInAt: string;
  clientSummary: string;
};

/** 会員ログイン履歴一覧 */
export async function fetchMemberLoginHistory(): Promise<
  MemberLoginHistoryEvent[]
> {
  const data = await apiGet<{ events: MemberLoginHistoryEvent[] }>(
    '/member/login-history',
  );
  return Array.isArray(data.events) ? data.events : [];
}

/** 規約再同意の応答 */
export type MemberRegistrationLegalConsentResult = {
  ok: boolean;
  user: AuthUser;
};

/** 会員規約・プライバシー再同意 */
export async function submitMemberRegistrationLegalConsent(): Promise<MemberRegistrationLegalConsentResult> {
  const result = await apiMutate<MemberRegistrationLegalConsentResult>(
    'POST',
    '/member/registration-legal-consent',
    { agreePrivacy: '1', agreeTerms: '1' },
  );

  if (result === null) {
    throw new Error('Empty registration-legal-consent response');
  }

  return result;
}
