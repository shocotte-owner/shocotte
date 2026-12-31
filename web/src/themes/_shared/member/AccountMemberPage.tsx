import { MemberAccountPage } from '@/components/site/MemberAccountPage';
import { MemberFallbackPage } from './MemberFallbackPage';

/** 会員マイページ（テーマ差し替えポイント） */
export function AccountMemberPage() {
  return (
    <MemberFallbackPage>
      <MemberAccountPage />
    </MemberFallbackPage>
  );
}
