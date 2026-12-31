import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminHref } from '@/lib/adminPath';
import type { AuthUser } from '@/lib/types';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { AdminNavItem } from './adminNav';
import { isAdminNavActive } from './adminNav';
import { AdminUserCard } from './AdminUserCard';

/** モバイルナビ表示中のスクロールとフォーカスを管理する */
function useMobileNavFocusLock() {
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      const element = returnFocusRef.current;
      if (element instanceof HTMLElement && document.contains(element)) {
        element.focus();
      }
    };
  }, []);

  return closeRef;
}

/** モバイル専用フルスクリーンナビ */
export function AdminMobileNav({
  pathname,
  visible,
  user,
  productVersion,
  onClose,
  onLogout,
}: {
  pathname: string;
  visible: AdminNavItem[];
  user: AuthUser;
  productVersion: string;
  onClose: () => void;
  onLogout: () => void;
}) {
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const navHrefs = visible.map((navItem) => navItem.href);
  const closeRef = useMobileNavFocusLock();

  return (
    <div
      id='admin-mobile-nav'
      role='dialog'
      aria-modal='true'
      aria-label={t('ui.shell.title')}
      className='fixed inset-0 z-50 flex flex-col bg-white md:hidden'
    >
      <div className='flex items-center justify-between border-b border-slate-300 px-4 py-3'>
        <div>
          <p className='text-lg font-bold text-slate-900'>
            {t('ui.shell.title')}
          </p>
          <p className='text-xs text-slate-500'>{t('ui.shell.subtitle')}</p>
        </div>
        <button
          ref={closeRef}
          type='button'
          onClick={onClose}
          aria-label={t('ui.shell.closeMenu')}
          className='inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-slate-100'
        >
          <svg
            width='20'
            height='20'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            aria-hidden
          >
            <path d='M6 6l12 12M18 6L6 18' />
          </svg>
        </button>
      </div>

      <nav className='flex-1 overflow-y-auto px-2 py-3'>
        <ul className='space-y-1'>
          {visible.map((item) => {
            const active = isAdminNavActive(pathname, item.href, navHrefs);
            const href = adminHref(item.href, basePath);

            return (
              <li key={item.href}>
                <Link
                  href={href}
                  onClick={onClose}
                  className={
                    active
                      ? 'block rounded-lg bg-slate-200 px-4 py-3.5 text-base font-semibold text-slate-900'
                      : 'block rounded-lg px-4 py-3.5 text-base text-slate-700 hover:bg-slate-100'
                  }
                >
                  {t(item.labelKey)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className='border-t border-slate-300 p-4'>
        <AdminUserCard
          user={user}
          productVersion={productVersion}
          onLogout={onLogout}
        />
      </div>
    </div>
  );
}
