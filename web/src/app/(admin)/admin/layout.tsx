import { AdminBasePathProvider } from '@/components/admin/AdminBasePathProvider';
import { fetchAdminBasePath } from '@/lib/adminPath';
import React from 'react';

/** 管理ルートは設定パスに依存するため動的 */
export const dynamic = 'force-dynamic';

/**
 * 管理画面ルートグループ（内部パス `/admin/*`）。
 * ブラウザ URL の第1セグメントは middleware が `SHOCOTTE_ADMIN_PATH` と照合して rewrite する。
 * 旧パスへのリダイレクトはしない（秘匿目的）。
 */
export default async function AdminBaseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = await fetchAdminBasePath();

  return (
    <AdminBasePathProvider basePath={configured}>
      {children}
    </AdminBasePathProvider>
  );
}
