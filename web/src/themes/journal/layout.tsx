import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { siteFooterPropsFromSettings } from '@/lib/siteFooterFromSettings';
import { parseNavItems } from '@/lib/siteMetadata';
import type { SiteLayoutProps } from '@/themes/_shared/contracts';
import { Inter, Lora } from 'next/font/google';
import Link from 'next/link';
import {
  journalFooterRuleClass,
  journalHeaderRuleClass,
  journalShellClass,
} from './shell';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-journal-sans',
});

const lora = Lora({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-journal-serif',
});

const navLinkClass =
  'shrink-0 whitespace-nowrap px-1 py-1 text-sm text-muted transition-colors hover:text-foreground';

const navLinkActiveClass = 'text-foreground font-medium';

/**
 * journal シェル（非 sticky・中央マストヘッド・コロフォンフッタは frame 差し替え）
 */
export async function JournalLayout({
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
  const siteDescription = settings.siteDescription?.trim() ?? '';
  const navItems = parseNavItems(settings.navItems);
  const { SiteNav, SiteUserMenu, SiteFooter } = frame;

  return (
    <div
      className={`theme-journal ${inter.variable} ${lora.variable} flex min-h-screen flex-col overflow-x-hidden`}
    >
      <header className='print:hidden'>
        <div className='flex items-center justify-end gap-3 px-4 pt-3 text-sm text-muted md:px-6'>
          {headerExtras}
          <SiteUserMenu
            user={session.user}
            canAccessBackend={canAccessBackend}
            settings={settings}
          />
        </div>
        <div className={`${journalShellClass} ${journalHeaderRuleClass}`}>
          <div className='space-y-3 py-8 text-center md:py-10'>
            <Link
              href={publicHref('/', publicI18n)}
              className='inline-block font-serif text-3xl font-semibold tracking-tight text-foreground transition-opacity hover:opacity-70 md:text-4xl'
            >
              {siteName}
            </Link>
            {siteDescription !== '' ? (
              <p className='mx-auto max-w-xl text-sm leading-relaxed text-muted md:text-[0.9375rem]'>
                {siteDescription}
              </p>
            ) : null}
          </div>
          <div
            data-nav-dropdown-anchor
            className='overflow-x-auto pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          >
            <SiteNav
              items={navItems}
              className='mx-auto flex w-max flex-nowrap items-center justify-center gap-5'
              linkClassName={navLinkClass}
              activeLinkClassName={navLinkActiveClass}
            />
          </div>
        </div>
      </header>

      <main
        className={`${journalShellClass} flex-1 py-12 md:py-16 print:max-w-none print:py-0`}
      >
        {children}
      </main>

      <div
        className={`${journalShellClass} ${journalFooterRuleClass} print:hidden`}
      >
        <SiteFooter
          {...siteFooterPropsFromSettings(settings, siteName)}
          className='py-10 text-sm text-muted'
        />
      </div>
    </div>
  );
}
