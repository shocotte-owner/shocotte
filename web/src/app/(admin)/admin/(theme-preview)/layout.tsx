import { canAccessBackend } from '@/lib/abilities';
import { fetchSession } from '@/lib/auth';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

/** テーマプレビューは認証・下書きに依存するため動的 */
export const dynamic = 'force-dynamic';

/** プレビューは索引しない */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * テーマプレビュー枠（AdminShell なし）。未ログインは 404
 */
export default async function ThemePreviewLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await fetchSession();
  if (!canAccessBackend(session)) {
    notFound();
  }

  return children;
}
