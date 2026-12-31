import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcProductsPageClient } from '@/modules/ec/EcProductsPageClient';
import { notFound } from 'next/navigation';

/** EC 商品一覧（ec モジュール有効時のみ） */
export default async function EcProductsPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcProductsPageClient />;
}
