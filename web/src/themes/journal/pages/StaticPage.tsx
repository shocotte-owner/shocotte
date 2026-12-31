import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { StaticPageProps } from '@/themes/_shared/contracts';
import { staticPageChromeFromPublicPage } from '@/themes/_shared/pages/staticPageChrome';
import { JournalPageIntro } from '../components/PageIntro';
import { journalPageStackClass, journalProseRuleClass } from '../shell';

/** journal テーマの固定ページ */
export async function JournalStaticPage({ page }: StaticPageProps) {
  const bodyHtml = page.body ? await sanitizeHtml(page.body) : '';
  const chrome = staticPageChromeFromPublicPage(page);
  const publicI18n = await fetchPublicI18n();
  const ctaHref =
    chrome.ctaHref === null ? null : publicHref(chrome.ctaHref, publicI18n);
  const showCta = chrome.ctaLabel !== null && ctaHref !== null;

  return (
    <article className={journalPageStackClass}>
      <JournalPageIntro
        eyebrow={chrome.eyebrow ?? undefined}
        title={page.title}
        description={chrome.lead ?? undefined}
      />
      {chrome.heroMediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
        <img
          src={chrome.heroMediaUrl}
          alt=''
          className='mt-6 max-h-96 w-full object-cover'
        />
      ) : null}
      {bodyHtml ? (
        <div
          className={`journal-prose prose-theme max-w-none ${journalProseRuleClass}`}
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />
      ) : null}
      {showCta ? (
        <p className='pt-4'>
          <a
            href={ctaHref}
            className='inline-flex border border-foreground px-4 py-2 text-sm font-medium text-foreground transition hover:bg-foreground hover:text-background'
          >
            {chrome.ctaLabel}
          </a>
        </p>
      ) : null}
    </article>
  );
}
