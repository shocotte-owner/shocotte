import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { StaticPageProps } from '@/themes/_shared/contracts';
import { staticPageChromeFromPublicPage } from '@/themes/_shared/pages/staticPageChrome';
import type { ReactElement } from 'react';

/** default テーマの通常固定ページ */
export async function DefaultStaticPage({
  page,
}: StaticPageProps): Promise<ReactElement> {
  const bodyHtml = page.body ? await sanitizeHtml(page.body) : '';
  const chrome = staticPageChromeFromPublicPage(page);
  const publicI18n = await fetchPublicI18n();
  const ctaHref =
    chrome.ctaHref === null ? null : publicHref(chrome.ctaHref, publicI18n);
  const showCta = chrome.ctaLabel !== null && ctaHref !== null;

  return (
    <article className='space-y-6'>
      <header className='space-y-2 border-b border-border pb-6'>
        {chrome.eyebrow ? (
          <p className='text-xs font-medium uppercase tracking-wide text-muted'>
            {chrome.eyebrow}
          </p>
        ) : null}
        <h1 className='text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
          {page.title}
        </h1>
        {chrome.lead ? (
          <p className='text-base leading-relaxed text-muted'>{chrome.lead}</p>
        ) : null}
      </header>
      {chrome.heroMediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
        <img
          src={chrome.heroMediaUrl}
          alt=''
          className='max-h-80 w-full object-cover'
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
            className='inline-flex border border-foreground px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent'
          >
            {chrome.ctaLabel}
          </a>
        </p>
      ) : null}
    </article>
  );
}
