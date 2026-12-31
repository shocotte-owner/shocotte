'use client';

import { MemberReturnPathProvider } from '@/components/site/MemberReturnPathProvider';
import { PublicI18nProvider } from '@/hooks/usePublicI18n';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { Suspense } from 'react';

/** 公開サイト layout 用の i18n Provider エントリ */
export function PublicI18nProviderShell({
  initial,
  children,
}: {
  initial: PublicI18nPayload;
  children: React.ReactNode;
}) {
  return (
    <PublicI18nProvider initial={initial}>
      <Suspense fallback={children}>
        <MemberReturnPathProvider>{children}</MemberReturnPathProvider>
      </Suspense>
    </PublicI18nProvider>
  );
}
