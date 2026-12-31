'use client';

import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminLink } from '@/components/admin/AdminLink';
import { AdminPageSection, AdminPanel } from '@/components/admin/ui';
import { USERS_ADMIN_LINKS } from '@/components/admin/usersAdminLinks';
import { UsersSubNav } from '@/components/admin/UsersSubNav';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { visibleAdminHubLinks } from '@/lib/adminAbilityNav';

/** ユーザー管理ハブ */
export default function AdminUsersHubPage() {
  const { t } = useAdminI18n();
  const sections = visibleAdminHubLinks(USERS_ADMIN_LINKS, useAdminAbilities());

  return (
    <div className='space-y-6'>
      <UsersSubNav />
      <AdminPageSection
        title={t('ui.pageMeta.users.title')}
        description={t('ui.pageMeta.users.hubDescription')}
      >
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
