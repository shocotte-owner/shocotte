import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcMailPageClient } from '@/modules/ec/EcMailPageClient';
import { notFound } from 'next/navigation';

/** EC 購入者メール文面（ec モジュール有効時のみ） */
export default async function EcMailPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcMailPageClient />;
}
