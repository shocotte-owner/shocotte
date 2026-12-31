import { apiGet, apiMutate } from './http';

/** 管理ユーザー API の応答 */
export type AdminUserPayload = {
  id: number;
  name: string | null;
  email: string;
  role: string;
  loginDisabled: boolean;
  isSuperuser: boolean;
  emailVerifiedAt?: string | null;
  deletedAt?: string | null;
};

/** 管理: ユーザー 1 件 */
export async function fetchAdminUser(
  userId: number,
): Promise<AdminUserPayload> {
  return apiGet(`/admin/users/${userId}`);
}

/** 管理: 会員メールアドレスを手動認証 */
export async function manuallyVerifyMemberEmail(
  userId: number,
): Promise<AdminUserPayload> {
  const result = await apiMutate<AdminUserPayload>(
    'PATCH',
    `/admin/users/${userId}/email-verification`,
  );

  if (result === null) {
    throw new Error('empty user response');
  }

  return result;
}
