import type { AuthUser } from '../types';
import { csrfJsonHeaders, ensureCsrf, throwApiError } from './http';

/** 認証 API のレスポンス形状 */
export interface AuthPayload {
  user: AuthUser | null;
  abilities?: string[];
  emailVerificationRequired?: boolean;
}

/** 追加認証が完了した管理ログイン */
export interface AdminLoginSuccess {
  status: 'authenticated';
  user: AuthUser;
  abilities?: string[];
}

/**
 * パスワード確認後の未完了要求
 *
 * 秘密鍵とリカバリーコードは、サーバーが一度だけ返すときだけ入る。
 */
export interface AdminLoginChallenge {
  status: 'challengeRequired' | 'enrollmentRequired';
  method: string;
  expiresAt: string;
  resendAvailableAt: string | null;
  maskedDestination: string | null;
  next: string;
  manualKey?: string | null;
  qrSvg?: string | null;
  recoveryCodes?: string[] | null;
}

/** 管理ログインの完了、または未完了の要求 */
export type AdminLoginResponse = AdminLoginSuccess | AdminLoginChallenge;

/**
 * 未完了の要求か
 *
 * @param body ログイン応答
 */
export function isAdminLoginChallenge(
  body: AdminLoginResponse,
): body is AdminLoginChallenge {
  return body.status !== 'authenticated';
}

/** CSRF 付きで認証系 POST を送信する */
async function postAuth(path: string, body: unknown): Promise<AuthPayload> {
  await ensureCsrf(true);
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    await throwApiError(res);
  }

  return (await res.json()) as AuthPayload;
}

/** CSRF 付き JSON を送り、管理ログインの状態を返す */
async function postAdminLogin(
  path: string,
  body: unknown,
): Promise<AdminLoginResponse> {
  await ensureCsrf(true);
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    await throwApiError(res);
  }

  return (await res.json()) as AdminLoginResponse;
}

/** 管理画面（バックエンド）ログイン。カスタマーアカウントは 403 で拒否される */
export function adminLogin(
  email: string,
  password: string,
  remember = false,
): Promise<AdminLoginResponse> {
  return postAdminLogin('/api/admin/login', { email, password, remember });
}

/** 同じブラウザーの未完了要求。無ければ null */
export async function fetchAdminLoginChallenge(): Promise<AdminLoginChallenge | null> {
  const res = await fetch('/api/admin/login/challenge', {
    credentials: 'include',
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (res.status === 401) {
    return null;
  }
  if (!res.ok) {
    await throwApiError(res);
  }
  const body = (await res.json()) as AdminLoginResponse;

  return isAdminLoginChallenge(body) ? body : null;
}

/** 追加認証コード、またはリカバリーコードを確認する */
export function verifyAdminLoginChallenge(
  code: string,
): Promise<AdminLoginResponse> {
  return postAdminLogin('/api/admin/login/challenge/verify', { code });
}

/** スーパーユーザから受け取った単回の復旧コードを確認する */
export function recoverAdminLogin(code: string): Promise<AdminLoginResponse> {
  return postAdminLogin('/api/admin/login/recovery', { code });
}

/** メール確認コードを再送する */
export async function resendAdminLoginChallenge(): Promise<AdminLoginChallenge> {
  const body = await postAdminLogin('/api/admin/login/challenge/resend', {});
  if (!isAdminLoginChallenge(body)) {
    throw new Error('resend did not return a challenge');
  }

  return body;
}

/** 未完了の要求を破棄する */
export async function cancelAdminLoginChallenge(): Promise<void> {
  await ensureCsrf(true);
  const res = await fetch('/api/admin/login/challenge/cancel', {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    await throwApiError(res);
  }
}

/** TOTP 登録の秘密鍵と QR を用意する */
export async function startAdminTotpEnrollment(): Promise<AdminLoginChallenge> {
  const body = await postAdminLogin('/api/admin/login/enrollment/start', {});
  if (!isAdminLoginChallenge(body)) {
    throw new Error('start did not return a challenge');
  }

  return body;
}

/** 準備中の TOTP コードを確認する */
export async function confirmAdminTotpEnrollment(
  code: string,
): Promise<AdminLoginResponse> {
  return postAdminLogin('/api/admin/login/enrollment/confirm', { code });
}

/** リカバリーコードの保存を確認し、ログインを完成する */
export function acknowledgeAdminLoginEnrollment(): Promise<AdminLoginResponse> {
  return postAdminLogin('/api/admin/login/enrollment/acknowledge', {});
}

/** 公開サイト（会員）ログイン。管理者・編集者アカウントは 403 で拒否される */
export function memberLogin(
  email: string,
  password: string,
): Promise<AuthPayload> {
  return postAuth('/api/member/login', { email, password });
}

/** 会員パスワード再設定メール送信 */
export async function requestPasswordReset(email: string): Promise<void> {
  await ensureCsrf(true);
  const res = await fetch('/api/member/password-reset', {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    await throwApiError(res);
  }
}

/** 会員パスワード再設定の確定 */
export async function completePasswordReset(payload: {
  email: string;
  token: string;
  password: string;
  passwordConfirmation: string;
}): Promise<void> {
  await ensureCsrf(true);
  const res = await fetch('/api/member/password-reset/complete', {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    await throwApiError(res);
  }
}

/** ログアウト（管理・会員共通。セッションを破棄する） */
export async function logout(): Promise<void> {
  await ensureCsrf();
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': csrfJsonHeaders()['X-XSRF-TOKEN'],
    },
  });
  if (!res.ok) {
    await throwApiError(res);
  }
}

/** 会員登録 */
export function memberRegister(payload: {
  email: string;
  password: string;
  name?: string | null;
  agreePrivacy?: '1';
  agreeTerms?: '1';
  redirect?: string;
}): Promise<AuthPayload> {
  const { redirect, ...body } = payload;
  return postAuth('/api/member/register', {
    ...body,
    ...(redirect !== undefined && redirect !== '' ? { redirect } : {}),
  });
}

/** 会員メールアドレス確認の再送（常に ok） */
export async function resendMemberEmailVerification(
  email: string,
): Promise<void> {
  await ensureCsrf(true);
  const res = await fetch('/api/member/email/verification-notification', {
    method: 'POST',
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    await throwApiError(res);
  }
}
