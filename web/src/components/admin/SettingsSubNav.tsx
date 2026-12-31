import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminHorizontalSubNav } from '@/components/admin/AdminHorizontalSubNav';
import { SETTINGS_ADMIN_LINKS } from '@/components/admin/settingsAdminLinks';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { visibleAdminLinks } from '@/lib/adminAbilityNav';
import { toCanonicalAdminPathname } from '@/lib/adminPath';
import { usePathname } from 'next/navigation';

/** サイト設定サブページ間ナビ */
export function SettingsSubNav() {
  const pathname = usePathname();
  const { t } = useAdminI18n();
  const links = visibleAdminLinks(SETTINGS_ADMIN_LINKS, useAdminAbilities());

  return (
    <AdminHorizontalSubNav
      scrollKey='admin-subnav-scroll:settings'
      ariaLabel={t('ui.nav.settingsSectionAria')}
      links={links}
      pathname={pathname}
      isActive={(item, currentPath) => {
        const canon = toCanonicalAdminPathname(currentPath);
        return (
          canon === item.href ||
          (item.href !== '/admin/settings' && canon.startsWith(`${item.href}/`))
        );
      }}
    />
  );
}
