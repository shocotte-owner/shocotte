'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

/** 管理者専用 FAB（テーマ非依存・右下。Next インジケータ同様に直上へメニュー） */
export function SiteAdminFab() {
  const { t } = usePublicI18n();
  const [open, setOpen] = useState(false);
  const [dashboardHref, setDashboardHref] = useState('/admin/dashboard');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchAdminBasePath().then((base) => {
      setDashboardHref(adminHref('/admin/dashboard', base));
    });
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    /** Escape でメニューを閉じる */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    /** FAB / メニュー外クリックで閉じる */
    const onDoc = (e: MouseEvent) => {
      const root = rootRef.current;
      if (root && !root.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div ref={rootRef} className='fixed right-4 bottom-4 z-[9999] print:hidden'>
      {open && (
        <nav
          aria-label={t('ui.adminFab.menuAria')}
          className='absolute right-0 bottom-full mb-2 min-w-44 overflow-hidden rounded-xl border border-neutral-200 bg-white py-1 shadow-lg'
        >
          <Link
            href={dashboardHref}
            className='flex items-center justify-between px-3 py-2 text-sm text-neutral-900 hover:bg-neutral-100'
            onClick={() => setOpen(false)}
          >
            {t('ui.adminFab.dashboard')}
          </Link>
        </nav>
      )}
      <button
        type='button'
        aria-label={t('ui.adminFab.menuAria')}
        aria-expanded={open}
        aria-haspopup='menu'
        onClick={() => setOpen((prev) => !prev)}
        className='flex h-10 w-10 items-center justify-center rounded-full bg-neutral-900 text-base font-bold text-white shadow-md hover:bg-neutral-800'
      >
        {t('ui.adminFab.label')}
      </button>
    </div>
  );
}
