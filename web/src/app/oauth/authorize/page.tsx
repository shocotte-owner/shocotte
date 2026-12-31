import {
  OAuthAuthorizePageClient,
  type OAuthAuthorizeSession,
} from '@/components/oauth/OAuthAuthorizePageClient';
import { fetchSession } from '@/lib/auth';
import { buildOAuthSessionEntryRedirect } from '@/lib/oauthAdminLoginRedirect';
import { userDisplayName } from '@/lib/userDisplayName';
import { redirect } from 'next/navigation';

/** OAuth authorize は常に動的 */
export const dynamic = 'force-dynamic';

/**
 * OAuth 同意画面（authorization_endpoint）
 *
 * 未ログインは管理プレフィックス外の短命・単回入口へ誘導し、ログイン後に戻す
 * OAuth 画面にログインフォームは置かない
 */
export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const queryString = buildAuthorizeQueryString(params);
  const authorizePath =
    queryString === '' ? '/oauth/authorize' : `/oauth/authorize?${queryString}`;
  const session = await fetchSession();
  const backendSessionActive = session.user?.canAccessBackend === true;
  const memberSessionActive =
    session.user !== null && !session.user.canAccessBackend;

  if (!backendSessionActive && !memberSessionActive) {
    redirect(buildOAuthSessionEntryRedirect(authorizePath));
  }

  const oauthSession: OAuthAuthorizeSession = {
    memberSessionActive,
    backendSessionActive,
    memberName: session.user
      ? userDisplayName(session.user.name, session.user.email)
      : undefined,
  };

  return (
    <OAuthAuthorizePageClient
      queryString={queryString}
      session={oauthSession}
    />
  );
}

/**
 * authorize クエリを安定した文字列にする
 *
 * @param params Next searchParams
 */
function buildAuthorizeQueryString(
  params: Record<string, string | string[] | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') {
      query.set(key, value);
      continue;
    }
    if (Array.isArray(value) && typeof value[0] === 'string') {
      query.set(key, value[0]);
    }
  }

  return query.toString();
}
