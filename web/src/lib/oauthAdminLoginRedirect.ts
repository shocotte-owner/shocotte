/**
 * OAuth authorize 未ログイン時の入口 URL（管理プレフィックス外）
 */

import {
  issueOAuthSessionEntryTicket,
  oauthSessionEntryHref,
} from '@/lib/oauthSessionEntryTicket';

/**
 * 未ログイン時に開く短命・単回の入口 URL
 *
 * `SHOCOTTE_ADMIN_PATH` のログインへは飛ばさない
 *
 * @param authorizePath `/oauth/authorize` またはクエリ付き
 */
export function buildOAuthSessionEntryRedirect(authorizePath: string): string {
  const ticket = issueOAuthSessionEntryTicket(authorizePath);
  if (ticket === null) {
    return '/oauth/authorize';
  }

  return oauthSessionEntryHref(ticket);
}
