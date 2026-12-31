import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { siteFooterPropsFromSettings } from '@/lib/siteFooterFromSettings';
import { parseNavItems } from '@/lib/siteMetadata';
import type { SiteLayoutProps } from '@/themes/_shared/contracts';
import Link from 'next/link';
import {
  defaultFooterRuleClass,
  defaultHeaderRuleClass,
  defaultNavLinkActiveClass,
  defaultNavLinkClass,
  defaultShellClass,
} from './shell';

/**
 * default テーマの公開サイトシェル
 *
 * GeneratePress 系: サイト名＋ユーティリティ上段、ナビ下段、読みやすい本文幅
 */
export async function DefaultLayout({
  children,
  session,
  settings,
  canAccessBackend,
  headerExtras,
  frame,
}: SiteLayoutProps) {
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);
  const siteName = settings.siteName ?? t('ui.product.defaultSiteName');
  const navItems = parseNavItems(settings.navItems);
  const { SiteNav, SiteUserMenu, SiteFooter } = frame;

  return (
    <div className='theme-default flex min-h-screen flex-col overflow-x-hidden'>
      <header
        className={`sticky top-0 z-50 bg-background/95 backdrop-blur-sm print:hidden ${defaultHeaderRuleClass}`}
      >
        <div className={defaultShellClass}>
          <div className='flex items-center justify-between gap-3 py-3.5 sm:py-4'>
            <Link
              href={publicHref('/', publicI18n)}
              className='shrink-0 text-lg font-semibold tracking-tight text-foreground transition-colors hover:text-accent sm:text-xl'
            >
              {siteName}
            </Link>
            <div className='flex shrink-0 items-center gap-2 whitespace-nowrap text-sm sm:gap-3'>
              {headerExtras}
              <SiteUserMenu
                user={session.user}
                canAccessBackend={canAccessBackend}
                settings={settings}
              />
            </div>
          </div>
          <div
            data-nav-dropdown-anchor
            className='overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          >
            <SiteNav
              items={navItems}
              className='flex w-max flex-nowrap items-center gap-5 sm:gap-6'
              linkClassName={defaultNavLinkClass}
              activeLinkClassName={defaultNavLinkActiveClass}
            />
          </div>
        </div>
      </header>

      <main
        className={`${defaultShellClass} flex-1 py-10 sm:py-12 md:py-14 print:max-w-none print:py-0`}
      >
        {children}
      </main>

      <div
        className={`${defaultShellClass} ${defaultFooterRuleClass} print:hidden`}
      >
        <SiteFooter
          {...siteFooterPropsFromSettings(settings, siteName)}
          className='py-8 text-sm text-muted sm:py-10'
        />
      </div>
    </div>
  );
}
