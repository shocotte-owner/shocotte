import { fetchSession } from '@/lib/auth';
import { memberAccountAdmissionRedirect } from '@/lib/memberAccountAdmission';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { resolveMemberPage } from '@/themes/_shared/loaders/memberPage';
import { redirect } from 'next/navigation';

/** 会員マイページ（SSR 准入） */
export default async function MemberAccountRoutePage() {
  const session = await fetchSession();
  const admission = memberAccountAdmissionRedirect(session.user);

  if (admission !== null) {
    redirect(await publicRedirectHref(admission));
  }

  const Account = await resolveMemberPage('account');
  return <Account />;
}
