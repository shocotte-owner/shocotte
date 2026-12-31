import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminHref } from '@/lib/adminPath';
import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';

/** 横スクロールサブナビのリンク定義 */
export interface AdminHorizontalSubNavLink {
  href: string;
  labelKey: string;
}

/** 横スクロールサブナビ */
export function AdminHorizontalSubNav({
  scrollKey,
  ariaLabel,
  links,
  pathname,
  isActive,
}: {
  scrollKey: string;
  ariaLabel: string;
  links: readonly AdminHorizontalSubNavLink[];
  pathname: string;
  isActive: (item: AdminHorizontalSubNavLink, pathname: string) => boolean;
}) {
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const navRef = useRef<HTMLElement>(null);

  /** 横スクロール位置を sessionStorage に保存 */
  function persistScroll() {
    const el = navRef.current;
    if (el) {
      sessionStorage.setItem(scrollKey, String(el.scrollLeft));
    }
  }

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) {
      return;
    }

    const saved = sessionStorage.getItem(scrollKey);
    if (saved !== null) {
      el.scrollLeft = Number(saved);
      return;
    }

    const activeEl = el.querySelector<HTMLElement>('[data-active="true"]');
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pathname, scrollKey]);

  return (
    <nav
      ref={navRef}
      className='-mx-1 mb-4 flex gap-2 overflow-x-auto border-b border-slate-200 px-1 pb-4 text-sm'
      aria-label={ariaLabel}
      onScroll={persistScroll}
    >
      {links.map((item) => {
        const active = isActive(item, pathname);
        const href = adminHref(item.href, basePath);

        return (
          <Link
            key={item.href}
            href={href}
            data-active={active ? 'true' : undefined}
            onClick={persistScroll}
            className={
              active
                ? 'shrink-0 whitespace-nowrap rounded border border-slate-300 bg-slate-200 px-3 py-1.5 font-semibold text-slate-900'
                : 'shrink-0 whitespace-nowrap rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100'
            }
          >
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
