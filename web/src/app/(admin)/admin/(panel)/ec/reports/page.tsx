import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcReportsPageClient } from '@/modules/ec/EcReportsPageClient';
import { notFound } from 'next/navigation';

/** EC 売上・帳票（ec モジュール有効時のみ） */
export default async function EcReportsPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcReportsPageClient />;
}
