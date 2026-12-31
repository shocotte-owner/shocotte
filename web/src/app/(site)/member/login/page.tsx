import { MemberBackendSessionNotice } from '@/components/site/MemberBackendSessionNotice';
import { fetchSession } from '@/lib/auth';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { resolveMemberPage } from '@/themes/_shared/loaders/memberPage';
import { redirect } from 'next/navigation';

/** 会員ログインページ（SSR 准入） */
export default async function MemberLoginPage() {
  const session = await fetchSession();

  if (session.user !== null && !session.user.canAccessBackend) {
    redirect(await publicRedirectHref('/'));
  }

  if (session.user?.canAccessBackend) {
    return <MemberBackendSessionNotice />;
  }

  const Login = await resolveMemberPage('login');
  return <Login />;
}
