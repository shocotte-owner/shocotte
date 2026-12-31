'use client';

import { AdminAbilitiesProvider } from '@/components/admin/AdminAbilitiesProvider';
import { AdminAuthUserProvider } from '@/components/admin/AdminAuthUserProvider';
import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { AdminI18nProvider, useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminSidebar } from '@/hooks/useAdminSidebar';
import { storeAdminFlash } from '@/lib/adminFlash';
import { getAdminPageMeta } from '@/lib/adminI18nHelpers';
import { adminHref } from '@/lib/adminPath';
import { logout } from '@/lib/browserClient';
import type { Ability, AuthUser } from '@/lib/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect } from 'react';
import { AdminFlash } from './AdminFlash';
import { AdminHeaderActions } from './AdminHeaderActions';
import { AdminMobileNav } from './AdminMobileNav';
import type { AdminNavItem } from './adminNav';
import { isAdminNavActive } from './adminNav';
import { AdminSidebarToggle } from './AdminSidebarToggle';
import { AdminUserCard } from './AdminUserCard';

/** デスクトップ専用サイドバー（md 以上） */
function AdminDesktopSidebar({
  open,
  pathname,
  visible,
  user,
  productVersion,
  onLogout,
}: {
  open: boolean;
  pathname: string;
  visible: AdminNavItem[];
  user: AuthUser;
  productVersion: string;
  onLogout: () => void;
}) {
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const navHrefs = visible.map((navItem) => navItem.href);

  return (
    <aside
      id='admin-sidebar'
      className={`hidden shrink-0 flex-col overflow-hidden border-r border-slate-300 bg-white transition-[width] duration-200 ease-in-out print:hidden md:flex ${
        open ? 'w-64' : 'w-0 border-r-0'
      }`}
      aria-hidden={!open}
    >
      <div className='w-64 border-b border-slate-300 p-4'>
        <p className='text-base font-bold text-slate-900'>
          {t('ui.shell.title')}
        </p>
        <p className='mt-1 text-xs text-slate-500'>{t('ui.shell.subtitle')}</p>
      </div>

      <nav className='w-64 flex-1 space-y-1 overflow-y-auto p-4 text-sm'>
        {visible.map((item) => {
          const active = isAdminNavActive(pathname, item.href, navHrefs);
          const href = adminHref(item.href, basePath);

          return (
            <Link
              key={item.href}
              href={href}
              className={
                active
                  ? 'block rounded border border-slate-300 bg-slate-200 px-3 py-2 font-semibold text-slate-900'
                  : 'block rounded px-3 py-2 text-slate-600 hover:bg-slate-100'
              }
            >
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className='w-64 border-t border-slate-300 p-4'>
        <AdminUserCard
          user={user}
          productVersion={productVersion}
          onLogout={onLogout}
        />
      </div>
    </aside>
  );
}

/** 管理画面シェル本体 */
function AdminShellInner({
  user,
  productVersion,
  navItems,
  children,
}: {
  user: AuthUser;
  productVersion: string;
  navItems: AdminNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const pageMeta = getAdminPageMeta(pathname, t);
  const { isDesktop, sidebarOpen, toggleSidebar, closeSidebar } =
    useAdminSidebar(pathname);

  useEffect(() => {
    document.title = `${pageMeta.title} | ${t('ui.shell.title')}`;
  }, [pageMeta.title, t]);

  const visible = navItems;

  /** 管理画面からログアウトする */
  async function handleLogout() {
    try {
      await logout();
      window.location.assign(adminHref('/admin/login', basePath));
    } catch (err) {
      storeAdminFlash(
        err instanceof Error ? err.message : t('ui.errors.logoutFailed'),
        'error',
      );
    }
  }

  return (
    <div className='min-h-screen bg-slate-100 text-slate-900 print:bg-white'>
      {!isDesktop && sidebarOpen && (
        <div className='print:hidden'>
          <AdminMobileNav
            pathname={pathname}
            visible={visible}
            user={user}
            productVersion={productVersion}
            onClose={closeSidebar}
            onLogout={() => void handleLogout()}
          />
        </div>
      )}

      <div className='flex min-h-screen print:block'>
        <AdminDesktopSidebar
          open={sidebarOpen}
          pathname={pathname}
          visible={visible}
          user={user}
          productVersion={productVersion}
          onLogout={() => void handleLogout()}
        />

        <div className='flex min-w-0 flex-1 flex-col'>
          <header className='sticky top-0 z-20 border-b border-slate-300 bg-white print:hidden md:border-slate-300'>
            <div className='flex h-14 items-center justify-between gap-3 px-4 md:h-16 md:px-6'>
              <div className='flex min-w-0 items-center gap-3'>
                <AdminSidebarToggle
                  open={sidebarOpen}
                  isDesktop={isDesktop}
                  onClick={toggleSidebar}
                />
                <div className='min-w-0 md:hidden'>
                  <p className='truncate text-xs text-slate-500'>
                    {t('ui.shell.title')}
                  </p>
                  <h1 className='truncate text-base font-bold text-slate-900'>
                    {pageMeta.title}
                  </h1>
                </div>
                <div className='min-w-0 hidden md:block'>
                  <h1 className='truncate text-base font-bold text-slate-900'>
                    {pageMeta.title}
                  </h1>
                  {pageMeta.description && (
                    <p className='mt-1 truncate text-xs text-slate-500'>
                      {pageMeta.description}
                    </p>
                  )}
                </div>
              </div>

              <AdminHeaderActions />
            </div>
          </header>

          <div className='print:hidden'>
            <AdminFlash />
          </div>

          <main className='mx-auto w-full max-w-6xl flex-1 space-y-4 p-4 md:space-y-6 md:p-6 print:max-w-none print:space-y-0 print:p-0'>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

/** 管理画面シェル（デスクトップ / モバイルでレイアウトを切替） */
export function AdminShell({
  user,
  productVersion,
  navItems,
  abilities,
  children,
}: {
  user: AuthUser;
  productVersion: string;
  navItems: AdminNavItem[];
  abilities: readonly Ability[];
  children: React.ReactNode;
}) {
  return (
    <AdminI18nProvider user={user}>
      <AdminAuthUserProvider user={user}>
        <AdminAbilitiesProvider abilities={abilities}>
          <AdminShellInner
            user={user}
            productVersion={productVersion}
            navItems={navItems}
          >
            {children}
          </AdminShellInner>
        </AdminAbilitiesProvider>
      </AdminAuthUserProvider>
    </AdminI18nProvider>
  );
}
