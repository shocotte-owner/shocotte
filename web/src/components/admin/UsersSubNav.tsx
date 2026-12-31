import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminHorizontalSubNav } from '@/components/admin/AdminHorizontalSubNav';
import { USERS_ADMIN_LINKS } from '@/components/admin/usersAdminLinks';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UsersListPath } from '@/hooks/useUsersPageState';
import { visibleAdminLinks } from '@/lib/adminAbilityNav';
import { toCanonicalAdminPathname } from '@/lib/adminPath';
import { usePathname } from 'next/navigation';

/** ユーザー管理サブページ間ナビ */
export function UsersSubNav({
  activeListHref,
}: {
  /** 編集画面などパスから判定できないとき、管理/会員タブのカレントを明示する */
  activeListHref?: UsersListPath;
} = {}) {
  const pathname = usePathname();
  const { t } = useAdminI18n();
  const links = visibleAdminLinks(USERS_ADMIN_LINKS, useAdminAbilities());

  return (
    <AdminHorizontalSubNav
      scrollKey='admin-subnav-scroll:users'
      ariaLabel={t('ui.nav.usersSectionAria')}
      links={links}
      pathname={pathname}
      isActive={(item, currentPath) => {
        if (activeListHref !== undefined) {
          return item.href === activeListHref;
        }

        const canon = toCanonicalAdminPathname(currentPath);
        return (
          canon === item.href ||
          (item.href !== '/admin/users' &&
            item.href !== '/admin/users/new' &&
            canon.startsWith(`${item.href}/`))
        );
      }}
    />
  );
}
