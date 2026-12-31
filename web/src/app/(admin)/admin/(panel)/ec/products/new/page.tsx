import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcProductFormPageClient } from '@/modules/ec/EcProductFormPageClient';
import { notFound } from 'next/navigation';

/** EC 商品新規作成（ec モジュール有効時のみ） */
export default async function EcProductNewPage() {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return <EcProductFormPageClient />;
}
