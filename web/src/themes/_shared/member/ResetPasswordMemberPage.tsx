import { MemberResetPasswordForm } from '@/components/site/MemberResetPasswordForm';
import { MemberFallbackPage } from './MemberFallbackPage';

/** パスワード再設定確定ページ（テーマ差し替えポイント） */
export function ResetPasswordMemberPage() {
  return (
    <MemberFallbackPage>
      <MemberResetPasswordForm />
    </MemberFallbackPage>
  );
}
