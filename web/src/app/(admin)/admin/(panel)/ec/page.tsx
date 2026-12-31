import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcHubPageClient } from '@/modules/ec/EcHubPageClient';
import { notFound } from 'next/navigation';

/** EC 管理ハブ（ec モジュール有効時のみ） */
export default async function EcPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcHubPageClient />;
}
