import { PublicI18nProviderShell } from '@/components/site/PublicI18nProviderShell';
import type { ReactNode } from 'react';
import { ThemePreviewInteractionGuard } from './ThemePreviewInteractionGuard';
import { loadSiteLayoutContext } from './loaders/siteLayout';

/**
 * 管理プレビュー用キャンバス。
 * テーマ Layout の main カラム（幅・余白・フォント）は使い、サイトヘッダー／フッターは出さない
 *
 * @param children テーマページ本文
 */
export async function ThemePreviewShell({ children }: { children: ReactNode }) {
  const ctx = await loadSiteLayoutContext();
  const ThemeLayout = ctx.theme.Layout;

  return (
    <PublicI18nProviderShell initial={ctx.publicI18n}>
      <ThemePreviewInteractionGuard>
        <div className='bg-background [&>div]:min-h-0 [&>div>header]:hidden [&>div>footer]:hidden [&>div>main~*]:hidden'>
          <ThemeLayout
            session={ctx.session}
            settings={ctx.settings}
            canAccessBackend={ctx.canAccessBackend}
            headerExtras={ctx.headerExtras}
            frame={ctx.theme.frame}
          >
            {children}
          </ThemeLayout>
        </div>
      </ThemePreviewInteractionGuard>
    </PublicI18nProviderShell>
  );
}
