import { AdminLoginPageClient } from '@/components/admin/AdminLoginPageClient';
import { fetchAdminLoginSegment, fetchSession } from '@/lib/auth';
import { userDisplayName } from '@/lib/userDisplayName';
import { notFound } from 'next/navigation';

// 秘匿セグメント運用に対応するため常に動的
/** 管理ログインは常に動的レンダリング */
export const dynamic = 'force-dynamic';

/**
 * 管理ログイン画面。URL は既定で /{adminPath}/login。
 * サイト設定 admin_login_path で第2セグメントを秘匿できる。
 * 第1セグメントは middleware が SHOCOTTE_ADMIN_PATH と照合して内部 /admin/* へ rewrite する
 */
export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ loginSegment: string }>;
}) {
  const { loginSegment } = await params;
  const segment = await fetchAdminLoginSegment();
  const session = await fetchSession();
  const memberSessionActive =
    session.user !== null && !session.user.canAccessBackend;

  if (loginSegment !== segment) {
    notFound();
  }

  return (
    <AdminLoginPageClient
      memberSessionActive={memberSessionActive}
      memberName={
        session.user
          ? userDisplayName(session.user.name, session.user.email)
          : undefined
      }
    />
  );
}
