import { MemberRegisterForm } from '@/components/site/MemberRegisterForm';
import { MemberFallbackPage } from './MemberFallbackPage';

/** 会員登録ページ（テーマ差し替えポイント） */
export function RegisterMemberPage() {
  return (
    <MemberFallbackPage>
      <MemberRegisterForm />
    </MemberFallbackPage>
  );
}
