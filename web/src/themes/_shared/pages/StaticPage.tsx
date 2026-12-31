import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { StaticPageProps } from '../contracts';
import { staticPageChromeFromPublicPage } from './staticPageChrome';

/** 通常固定ページ */
export async function StaticPage({ page }: StaticPageProps) {
  const bodyHtml = page.body ? await sanitizeHtml(page.body) : '';
  const chrome = staticPageChromeFromPublicPage(page);
  const publicI18n = await fetchPublicI18n();
  const ctaHref =
    chrome.ctaHref === null ? null : publicHref(chrome.ctaHref, publicI18n);
  const showCta = chrome.ctaLabel !== null && ctaHref !== null;

  return (
    <article className='space-y-4'>
      {chrome.eyebrow ? (
        <p className='text-xs font-medium tracking-wide text-muted'>
          {chrome.eyebrow}
        </p>
      ) : null}
      <h1 className='text-2xl font-bold'>{page.title}</h1>
      {chrome.lead ? <p className='text-sm text-muted'>{chrome.lead}</p> : null}
      {chrome.heroMediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
        <img
          src={chrome.heroMediaUrl}
          alt=''
          className='max-h-80 w-full rounded object-cover'
        />
      ) : null}
      {bodyHtml ? (
        <div
          className='prose-theme max-w-none'
          dangerouslySetInnerHTML={{
            __html: bodyHtml,
          }}
        />
      ) : null}
      {showCta ? (
        <p>
          <a
            href={ctaHref}
            className='inline-flex rounded border border-foreground px-4 py-2 text-sm font-medium text-foreground transition hover:bg-foreground hover:text-background'
          >
            {chrome.ctaLabel}
          </a>
        </p>
      ) : null}
    </article>
  );
}
