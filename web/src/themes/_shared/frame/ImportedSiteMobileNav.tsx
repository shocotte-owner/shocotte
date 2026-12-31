'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { SiteNavItem } from '@/lib/siteMetadata';
import { ImportedSiteNavItems } from '@/themes/_shared/frame/ImportedSiteNavItems';
import { useEffect, useRef, useState } from 'react';

/** ハンバーガーアイコン */
function MobileNavMenuIcon() {
  return (
    <svg
      className='h-5 w-5'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.5'
      aria-hidden='true'
    >
      <path
        strokeLinecap='round'
        strokeLinejoin='round'
        d='M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5'
      />
    </svg>
  );
}

/**
 * ヘッダ下端の Y 座標を取る（固定パネルの top 用）
 *
 * @param from 起点要素（通常はトグル）
 */
function headerBottomPx(from: HTMLElement | null): number {
  const header = from?.closest('header');
  if (!header) {
    return 0;
  }

  return header.getBoundingClientRect().bottom;
}

/**
 * 狭幅用ナビ（ヘッダ下の全幅縦リスト。dropdown シェルにしない）
 *
 * @param items          nav_items
 * @param toggleClassName 例: md:hidden
 */
export function ImportedSiteMobileNav({
  items,
  toggleClassName,
}: {
  items: SiteNavItem[];
  toggleClassName: string;
}) {
  const { t } = usePublicI18n();
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [panelTop, setPanelTop] = useState(0);

  useEffect(() => {
    if (!open) {
      return;
    }

    /** ヘッダ下にパネル上端を合わせる */
    function syncPanelTop() {
      setPanelTop(headerBottomPx(triggerRef.current));
    }

    syncPanelTop();
    window.addEventListener('resize', syncPanelTop);
    window.addEventListener('scroll', syncPanelTop, true);
    return () => {
      window.removeEventListener('resize', syncPanelTop);
      window.removeEventListener('scroll', syncPanelTop, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    /** トグル・パネル外クリックで閉じる */
    function onDocPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) {
        return;
      }
      if (panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    document.addEventListener('pointerdown', onDocPointerDown);
    return () => document.removeEventListener('pointerdown', onDocPointerDown);
  }, [open]);

  if (items.length === 0) {
    return null;
  }

  const itemClassName =
    'block w-full py-3 text-left text-base text-foreground transition-colors hover:text-accent';

  return (
    <>
      <div
        ref={triggerRef}
        className={`relative shrink-0 ${toggleClassName}`.trim()}
      >
        <button
          type='button'
          data-testid='public-mobile-nav-trigger'
          aria-haspopup='true'
          aria-expanded={open}
          aria-label={open ? t('ui.nav.closeMenu') : t('ui.nav.openMenu')}
          onClick={() => setOpen((prev) => !prev)}
          className='flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:text-foreground aria-expanded:text-foreground'
        >
          <MobileNavMenuIcon />
        </button>
      </div>
      {open ? (
        <div
          ref={panelRef}
          data-testid='public-mobile-nav'
          className='fixed inset-x-0 z-40 border-b border-border bg-background'
          style={{ top: panelTop }}
        >
          <nav
            aria-label={t('ui.nav.mobileAria')}
            className='mx-auto flex w-full max-w-7xl flex-col px-4 py-2 sm:px-6 lg:px-8'
          >
            <ImportedSiteNavItems items={items} linkClassName={itemClassName} />
          </nav>
        </div>
      ) : null}
    </>
  );
}
