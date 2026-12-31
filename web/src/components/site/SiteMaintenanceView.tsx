import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { SiteSettings } from '@/lib/siteSettingsShared';

/**
 * 公開サイト全体のメンテナンス表示
 *
 * @param settings 公開設定
 */
export async function SiteMaintenanceView({
  settings,
}: {
  settings: SiteSettings;
}) {
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);
  const siteName = settings.siteName?.trim() || t('ui.product.defaultSiteName');
  const message =
    settings.siteMaintenanceMessage?.trim() || t('ui.maintenance.fallback');

  return (
    <main className='mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-16 text-center sm:px-6'>
      <p className='text-sm text-muted'>{siteName}</p>
      <h1
        className='mt-3 text-2xl font-bold text-foreground sm:text-3xl'
        data-testid='site-maintenance-title'
      >
        {t('ui.maintenance.title')}
      </h1>
      <p
        className='mt-6 whitespace-pre-wrap text-base leading-relaxed text-foreground'
        data-testid='site-maintenance-message'
      >
        {message}
      </p>
    </main>
  );
}
