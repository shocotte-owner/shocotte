import { MemberBackendSessionNotice } from '@/components/site/MemberBackendSessionNotice';
import { fetchSession } from '@/lib/auth';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { resolveMemberPage } from '@/themes/_shared/loaders/memberPage';
import { redirect } from 'next/navigation';

/** 会員パスワード再設定確定ページ（SSR 准入） */
export default async function ResetPasswordPage() {
  const session = await fetchSession();

  if (session.user !== null && !session.user.canAccessBackend) {
    redirect(await publicRedirectHref('/member/account'));
  }

  if (session.user?.canAccessBackend) {
    return <MemberBackendSessionNotice />;
  }

  const ResetPassword = await resolveMemberPage('resetPassword');
  return <ResetPassword />;
}
