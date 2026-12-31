import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { EcOrderDetailPageClient } from '@/modules/ec/EcOrderDetailPageClient';
import { notFound } from 'next/navigation';

/** EC 注文詳細（ec モジュール有効時のみ） */
export default async function EcOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const modules = await fetchEnabledModules();

  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId < 1) {
    notFound();
  }

  return <EcOrderDetailPageClient orderId={orderId} />;
}
