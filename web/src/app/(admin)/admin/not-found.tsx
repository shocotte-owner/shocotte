import AdminNotFoundRedirect from '@/components/admin/AdminNotFoundRedirect';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';

/**
 * 管理画面内の not found。
 * 公開向けルート `not-found` は出さず、表示されたときに管理 TOP（ダッシュボード）へ送る
 */
export default async function AdminNotFound() {
  const basePath = await fetchAdminBasePath();

  return (
    <AdminNotFoundRedirect href={adminHref('/admin/dashboard', basePath)} />
  );
}
