import { MemberLoginForm } from '@/components/site/MemberLoginForm';
import { MemberFallbackPage } from './MemberFallbackPage';

/** 会員ログインページ（テーマ差し替えポイント） */
export function LoginMemberPage() {
  return (
    <MemberFallbackPage>
      <MemberLoginForm />
    </MemberFallbackPage>
  );
}
