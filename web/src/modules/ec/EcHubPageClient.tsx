'use client';

import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminLink } from '@/components/admin/AdminLink';
import { AdminPageSection, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { visibleAdminHubLinks } from '@/lib/adminAbilityNav';
import { EC_ADMIN_LINKS } from '@/modules/ec/ecAdminLinks';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';

/** EC 管理ハブ */
export function EcHubPageClient() {
  const { t } = useAdminI18n();
  const sections = visibleAdminHubLinks(EC_ADMIN_LINKS, useAdminAbilities());

  return (
    <EcSubNavFrame>
      <AdminPageSection
        title={t('ui.pageMeta.ec.title')}
        description={t('ui.pageMeta.ec.hubDescription')}
      >
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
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
    </EcSubNavFrame>
  );
}
