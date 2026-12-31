import {
  verifyOAuthSessionEntryTicket,
  type OAuthSessionEntryPayload,
} from '@/lib/oauthSessionEntryTicket';
import type { Session } from '@/lib/types';

/** サーバーが読み取る Cookie セッションと ticket 消費状態 */
export type OAuthSessionEntryConsumptionContext = {
  session: () => Promise<Session>;
  isUsed: (jti: string) => boolean | Promise<boolean>;
  markUsed: (payload: OAuthSessionEntryPayload) => void | Promise<void>;
};

/** 管理認証確認後にだけ返す OAuth 戻り先 */
export type OAuthSessionEntryConsumptionResult =
  { status: 200; returnPath: string } | { status: 401 | 403 | 404 };

/** 管理認証の最終完了と ticket の有効期間をサーバーで確認してから消費する */
export async function consumeOAuthSessionEntryTicket(
  ticket: string,
  context: OAuthSessionEntryConsumptionContext,
): Promise<OAuthSessionEntryConsumptionResult> {
  const payload = verifyOAuthSessionEntryTicket(ticket);
  if (payload === null || (await context.isUsed(payload.jti)))
    return { status: 404 };
  const session = await context.session();
  if (session.user === null) return { status: 401 };
  if (!session.user.canAccessBackend) return { status: 403 };
  if (verifyOAuthSessionEntryTicket(ticket) === null) return { status: 404 };
  await context.markUsed(payload);
  return { status: 200, returnPath: payload.authorizePath };
}
