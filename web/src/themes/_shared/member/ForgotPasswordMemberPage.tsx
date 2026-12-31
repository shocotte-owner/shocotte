import { MemberForgotPasswordForm } from '@/components/site/MemberForgotPasswordForm';
import { MemberFallbackPage } from './MemberFallbackPage';

/** パスワード再設定メール送信ページ（テーマ差し替えポイント） */
export function ForgotPasswordMemberPage() {
  return (
    <MemberFallbackPage>
      <MemberForgotPasswordForm />
    </MemberFallbackPage>
  );
}
