import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcOrdersPageClient } from '@/modules/ec/EcOrdersPageClient';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

/** EC 注文一覧（ec モジュール有効時のみ。?userId= は Client で処理） */
export default async function EcOrdersPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return (
    <Suspense fallback={null}>
      <EcOrdersPageClient />
    </Suspense>
  );
}
