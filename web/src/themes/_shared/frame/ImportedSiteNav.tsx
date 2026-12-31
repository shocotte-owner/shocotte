'use client';

import type { SiteNavItem } from '@/lib/siteMetadata';
import { ImportedSiteMobileNav } from '@/themes/_shared/frame/ImportedSiteMobileNav';
import { ImportedSiteNavItems } from '@/themes/_shared/frame/ImportedSiteNavItems';
import {
  mobileNavShellClassName,
  mobileNavToggleClassName,
} from '@/themes/_shared/frame/importedSiteNavBreakpoint';

/**
 * 取込テーマのグローバルナビ（デスクトップ class 保持＋ SP 代替導線）
 *
 * 部品の `hidden md:flex` 等で狭幅が消えるとき、製品側でハンバーガー＋縦メニューを出す。
 * トグルはヘッダ中央に孤立させず、狭幅では右寄せする。
 */
export function ImportedSiteNav({
  className,
  items,
  linkClassName,
}: {
  className?: string;
  items: SiteNavItem[];
  linkClassName?: string;
}) {
  const navClassName = className ?? '';
  const toggleClassName = mobileNavToggleClassName(navClassName);

  const nav = (
    <nav className={navClassName || undefined}>
      <ImportedSiteNavItems items={items} linkClassName={linkClassName} />
    </nav>
  );

  if (toggleClassName === null) {
    return nav;
  }

  return (
    <div className={mobileNavShellClassName(toggleClassName)}>
      {nav}
      <ImportedSiteMobileNav items={items} toggleClassName={toggleClassName} />
    </div>
  );
}
