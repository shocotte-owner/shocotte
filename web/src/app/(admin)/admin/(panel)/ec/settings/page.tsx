import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcPageClient } from '@/modules/ec/EcPageClient';
import { notFound } from 'next/navigation';

/** EC 設定・マスタ（ec モジュール有効時のみ） */
export default async function EcSettingsPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcPageClient />;
}
