import { AdminShell } from '@/components/admin/AdminShell';
import { canAccessBackend } from '@/lib/abilities';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';
import {
  fetchAdminLoginSegment,
  fetchProductVersion,
  fetchSession,
} from '@/lib/auth';
import { fetchEnabledModules } from '@/lib/modules';
import { buildAdminNav } from '@/modules/registry';
import { redirect } from 'next/navigation';
import React from 'react';
import 'react-day-picker/style.css';

// 管理画面は SEO 不要なので動的。認証状態でガードする
/** 管理パネルは認証状態に依存するため動的 */
export const dynamic = 'force-dynamic';

/** 管理パネル共通レイアウト（認証ガード付き） */
export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, productVersion] = await Promise.all([
    fetchSession(),
    fetchProductVersion(),
  ]);
  const enabledModules = await fetchEnabledModules();
  const navItems = buildAdminNav(
    enabledModules,
    session.abilities,
    session.user?.role,
    session.user?.isAdminRole,
  );

  // バックエンドに入れないユーザ（未ログイン・カスタマー）は管理ログインへ。
  // 秘匿セグメント運用時は Location に秘匿値を載せず公開トップへ送る
  if (!canAccessBackend(session)) {
    const segment = await fetchAdminLoginSegment();
    const basePath = await fetchAdminBasePath();
    redirect(segment === 'login' ? adminHref('/admin/login', basePath) : '/');
  }

  return (
    <AdminShell
      user={session.user!}
      productVersion={productVersion}
      navItems={navItems}
      abilities={session.abilities}
    >
      {children}
    </AdminShell>
  );
}
