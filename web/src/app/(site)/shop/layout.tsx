import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

/** ec 無効時は /shop 配下を 404 */
export default async function ShopLayout({
  children,
}: {
  children: ReactNode;
}) {
  const modules = await fetchEnabledModules();
  if (!isModuleEnabled('ec', modules)) {
    notFound();
  }

  return children;
}
