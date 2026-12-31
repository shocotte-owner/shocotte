import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { RbacPageClient } from '@/modules/rbac/RbacPageClient';
import { notFound } from 'next/navigation';

/** ロール・権限管理（rbac モジュール有効時のみ） */
export default async function RbacPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('rbac', modules)) {
    notFound();
  }

  return <RbacPageClient />;
}
