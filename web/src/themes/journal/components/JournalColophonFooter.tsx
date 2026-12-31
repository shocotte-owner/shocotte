import { fetchAdminBasePath } from '@/lib/adminPath';
import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import {
  filterPublicFooterLinkColumns,
  parseFooterLinkColumns,
} from '@/lib/siteFooterLinkColumns';
import type { SiteFooterProps } from '@/themes/_shared/contracts';
import Link from 'next/link';

/**
 * journal 向けコロフォン型フッタ（中央・リンクを中黒で区切る）
 */
export async function JournalColophonFooter({
  siteName,
  className = '',
  descriptionHtml,
  copyrightHtml,
  linkColumnsJson,
}: SiteFooterProps) {
  const adminBasePath = await fetchAdminBasePath();
  const publicI18n = await fetchPublicI18n();
  const columns = filterPublicFooterLinkColumns(
    parseFooterLinkColumns(linkColumnsJson),
    adminBasePath,
  );
  const links = columns.flatMap((column) => column.links);
  const safeDescription = descriptionHtml?.trim()
    ? await sanitizeHtml(descriptionHtml)
    : '';
  const safeCopyright = copyrightHtml?.trim()
    ? await sanitizeHtml(copyrightHtml)
    : '';

  return (
    <footer className={className}>
      <div className='flex flex-col items-center gap-4 text-center'>
        {safeDescription ? (
          <div
            className='journal-prose max-w-prose text-sm leading-relaxed text-muted'
            dangerouslySetInnerHTML={{ __html: safeDescription }}
          />
        ) : null}
        {links.length > 0 ? (
          <nav>
            <ul className='flex flex-wrap items-center justify-center gap-y-2 text-sm text-muted'>
              {links.map((link, index) => (
                <li
                  key={`${link.href}-${link.label}`}
                  className='flex items-center'
                >
                  {index > 0 ? (
                    <span className='px-2.5 text-border' aria-hidden>
                      ·
                    </span>
                  ) : null}
                  <Link
                    href={publicHref(link.href, publicI18n)}
                    className='transition-colors hover:text-foreground'
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {safeCopyright ? (
          <div
            className='text-xs tracking-wide text-muted'
            dangerouslySetInnerHTML={{ __html: safeCopyright }}
          />
        ) : (
          <span className='text-xs tracking-wide text-muted'>{siteName}</span>
        )}
      </div>
    </footer>
  );
}
