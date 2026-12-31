import { CanonicalHostRedirect } from '@/components/CanonicalHostRedirect';
import { PublicFlashHost } from '@/components/PublicFlashHost';
import { isAdminPathname } from '@/lib/adminPath';
import { SHOCOTTE_PATHNAME_HEADER } from '@/lib/publicBreadcrumbHeaders';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { resolveRootHtmlLang } from '@/lib/resolveRootHtmlLang';
import { resolveShocotteAdminPath } from '@/lib/resolveShocotteAdminPath';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import React from 'react';
import './globals.css';

/** アプリ全体のメタデータ */
export const metadata: Metadata = {
  title: 'Shocotte',
  description: '汎用 CMS',
};

/** ルートレイアウト（全ページ共通） */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get(SHOCOTTE_PATHNAME_HEADER) ?? '/';
  const adminBase = resolveShocotteAdminPath(process.env.SHOCOTTE_ADMIN_PATH);
  const publicLocale = isAdminPathname(pathname, adminBase)
    ? 'ja'
    : (await fetchPublicI18n()).locale;

  return (
    <html
      lang={resolveRootHtmlLang({ pathname, adminBase, publicLocale })}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <CanonicalHostRedirect />
        <PublicFlashHost />
        {children}
      </body>
    </html>
  );
}
