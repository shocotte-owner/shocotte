import { PublicI18nProviderShell } from '@/components/site/PublicI18nProviderShell';
import { SiteAdminFab } from '@/components/site/SiteAdminFab';
import { SiteMaintenanceView } from '@/components/site/SiteMaintenanceView';
import { isSiteMaintenanceEnabled } from '@/lib/siteSettingsShared';
import { loadPublicBreadcrumbItems } from '@/themes/_shared/loaders/publicBreadcrumb';
import { loadSiteLayoutContext } from '@/themes/_shared/loaders/siteLayout';
import 'react-day-picker/style.css';

/** 公開サイトはセッションに依存するため動的 */
export const dynamic = 'force-dynamic';

/** 公開サイト共通レイアウト（テーマ委譲） */
export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await loadSiteLayoutContext();
  if (isSiteMaintenanceEnabled(ctx.settings)) {
    return (
      <PublicI18nProviderShell initial={ctx.publicI18n}>
        <SiteMaintenanceView settings={ctx.settings} />
        {ctx.canAccessBackend && <SiteAdminFab />}
      </PublicI18nProviderShell>
    );
  }

  const ThemeLayout = ctx.theme.Layout;
  const breadcrumbItems =
    ctx.theme.breadcrumbInLayout === true
      ? await loadPublicBreadcrumbItems()
      : null;

  return (
    <PublicI18nProviderShell initial={ctx.publicI18n}>
      <ThemeLayout
        session={ctx.session}
        settings={ctx.settings}
        canAccessBackend={ctx.canAccessBackend}
        headerExtras={ctx.headerExtras}
        breadcrumbItems={breadcrumbItems}
        frame={ctx.theme.frame}
      >
        {children}
      </ThemeLayout>
      {ctx.canAccessBackend && <SiteAdminFab />}
    </PublicI18nProviderShell>
  );
}
