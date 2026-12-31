import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminHorizontalSubNav } from '@/components/admin/AdminHorizontalSubNav';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { visibleAdminLinks } from '@/lib/adminAbilityNav';
import { toCanonicalAdminPathname } from '@/lib/adminPath';
import { EC_ADMIN_LINKS } from '@/modules/ec/ecAdminLinks';
import { usePathname } from 'next/navigation';

/** EC サブページ間ナビ */
export function EcSubNav() {
  const pathname = usePathname();
  const { t } = useAdminI18n();
  const links = visibleAdminLinks(EC_ADMIN_LINKS, useAdminAbilities());

  return (
    <AdminHorizontalSubNav
      scrollKey='admin-subnav-scroll:ec'
      ariaLabel={t('ui.nav.ecSectionAria')}
      links={links}
      pathname={pathname}
      isActive={(item, currentPath) => {
        const canon = toCanonicalAdminPathname(currentPath);

        return (
          canon === item.href ||
          (item.href !== '/admin/ec' && canon.startsWith(`${item.href}/`))
        );
      }}
    />
  );
}
