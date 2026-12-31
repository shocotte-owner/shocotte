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
import { match } from 'ts-pattern';

/** リンク列数に応じたフッタ列レイアウト（シェル全幅を均等分割） */
function footerColumnsLayoutClass(columnCount: number): string {
  return match(columnCount)
    .with(1, () => 'grid w-full grid-cols-1 gap-6')
    .with(2, () => 'grid w-full grid-cols-1 gap-8 sm:grid-cols-2')
    .with(3, () => 'grid w-full grid-cols-1 gap-6 sm:grid-cols-3')
    .otherwise(
      () => 'grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4',
    );
}

/** 公開サイト共通フッター */
export async function SiteFooter({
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
  const safeDescription = descriptionHtml?.trim()
    ? await sanitizeHtml(descriptionHtml)
    : '';
  const safeCopyright = copyrightHtml?.trim()
    ? await sanitizeHtml(copyrightHtml)
    : '';

  return (
    <footer className={className}>
      <div className='flex w-full flex-col gap-8'>
        {safeDescription ? (
          <div
            className='prose-theme max-w-prose text-sm leading-relaxed text-muted'
            dangerouslySetInnerHTML={{ __html: safeDescription }}
          />
        ) : null}
        {columns.length > 0 ? (
          <div className={footerColumnsLayoutClass(columns.length)}>
            {columns.map((column) => (
              <nav key={column.title} className='space-y-2 text-left'>
                <h3 className='text-sm font-semibold text-foreground'>
                  {column.title}
                </h3>
                <ul className='space-y-1.5 text-sm text-muted'>
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.href}-${link.label}`}>
                      <Link
                        href={publicHref(link.href, publicI18n)}
                        className='transition-colors hover:text-accent hover:underline'
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        ) : null}
        {safeCopyright ? (
          <div
            className='border-t border-border pt-6 text-center text-sm text-muted'
            dangerouslySetInnerHTML={{ __html: safeCopyright }}
          />
        ) : (
          <span className='border-t border-border pt-6 text-center text-sm text-muted'>
            {siteName}
          </span>
        )}
      </div>
    </footer>
  );
}
