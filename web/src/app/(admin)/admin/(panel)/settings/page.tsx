'use client';

import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { AdminLink } from '@/components/admin/AdminLink';
import { SETTINGS_ADMIN_LINKS } from '@/components/admin/settingsAdminLinks';
import { SettingsSubNav } from '@/components/admin/SettingsSubNav';
import { AdminPageSection, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { visibleAdminHubLinks } from '@/lib/adminAbilityNav';

/** サイト設定ハブ */
export default function AdminSettingsHubPage() {
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const sections = visibleAdminHubLinks(
    SETTINGS_ADMIN_LINKS,
    useAdminAbilities(),
  );

  return (
    <div className='space-y-6'>
      <SettingsSubNav />
      <AdminPageSection
        title={t('ui.pageMeta.settings.title')}
        description={t('ui.pageMeta.settings.hubDescription')}
      >
        <p
          className='mb-4 text-sm text-slate-600'
          data-testid='admin-path-engineer-note'
        >
          {t('ui.settings.adminPathEngineerNote', { path: basePath })}
        </p>
        <div className='grid gap-4 sm:grid-cols-2'>
          {sections.map((section) => (
            <AdminLink key={section.href} href={section.href} className='block'>
              <AdminPanel className='h-full transition hover:border-slate-400'>
                <h2 className='font-semibold text-slate-900'>
                  {t(section.titleKey)}
                </h2>
                <p className='mt-1 text-sm text-slate-500'>
                  {t(section.descriptionKey)}
                </p>
              </AdminPanel>
            </AdminLink>
          ))}
        </div>
      </AdminPageSection>
    </div>
  );
}
