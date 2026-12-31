import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcProductFormPageClient } from '@/modules/ec/EcProductFormPageClient';
import { notFound } from 'next/navigation';

/** EC 商品編集（ec モジュール有効時のみ） */
export default async function EcProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId < 1) {
    notFound();
  }

  return <EcProductFormPageClient productId={productId} />;
}
