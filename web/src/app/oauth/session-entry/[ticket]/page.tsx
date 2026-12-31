import { AdminLoginPageClient } from '@/components/admin/AdminLoginPageClient';
import { fetchSession } from '@/lib/auth';
import {
  oauthSessionEntryUsedCookieName,
  verifyOAuthSessionEntryTicket,
} from '@/lib/oauthSessionEntryTicket';
import { userDisplayName } from '@/lib/userDisplayName';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

/** ticket 入口は常に動的 */
export const dynamic = 'force-dynamic';

/**
 * OAuth 用の短命・単回ログイン入口（管理プレフィックス外）
 *
 * 既存の管理ログイン部品を載せる。本物の admin ログイン URL へは飛ばさない
 */
export default async function OAuthSessionEntryPage({
  params,
}: {
  params: Promise<{ ticket: string }>;
}) {
  const { ticket: rawTicket } = await params;
  const ticket = decodeURIComponent(rawTicket);
  const payload = verifyOAuthSessionEntryTicket(ticket);
  if (payload === null) {
    notFound();
  }

  const jar = await cookies();
  if (jar.get(oauthSessionEntryUsedCookieName(payload.jti))?.value === '1') {
    notFound();
  }

  const session = await fetchSession();
  if (session.user?.canAccessBackend === true) {
    redirect(payload.authorizePath);
  }

  const memberSessionActive =
    session.user !== null && !session.user.canAccessBackend;

  return (
    <AdminLoginPageClient
      memberSessionActive={memberSessionActive}
      memberName={
        session.user
          ? userDisplayName(session.user.name, session.user.email)
          : undefined
      }
      oauthReturnPath={payload.authorizePath}
      oauthEntryTicket={ticket}
    />
  );
}
