import {
  formatPaginationLabel,
  mapPaginatorLinksToListPath,
} from '@/lib/pagination';
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { Paginated } from '@/lib/types';
import Link from 'next/link';

/** 公開一覧のページ送り（SSR。lastPage が 1 以下なら出さない） */
export function PublicPagination({
  listPath,
  paginator,
  locale,
  t,
  className,
}: {
  listPath: string;
  paginator: Pick<Paginated<unknown>, 'lastPage' | 'links'>;
  locale: PublicHrefLocale;
  t: PublicTranslateFn;
  /** 部品 HTML の class（省略時は pt-2） */
  className?: string;
}) {
  if (paginator.lastPage <= 1) {
    return null;
  }

  const items = mapPaginatorLinksToListPath(listPath, paginator.links);
  if (items.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={t('ui.pagination.navAria')}
      className={className ?? 'pt-2'}
    >
      <ul className='flex flex-wrap justify-center gap-1'>
        {items.map((item, index) => {
          const label = formatPaginationLabel(item.label, t);
          const className = item.active
            ? 'inline-flex min-h-9 min-w-9 items-center justify-center rounded px-3 text-sm font-medium bg-accent text-white'
            : 'inline-flex min-h-9 min-w-9 items-center justify-center rounded px-3 text-sm text-accent hover:underline';

          if (item.href !== null && !item.active) {
            return (
              <li key={index}>
                <Link
                  href={publicHref(item.href, locale)}
                  className={className}
                >
                  {label}
                </Link>
              </li>
            );
          }

          return (
            <li key={index}>
              <span
                aria-current={item.active ? 'page' : undefined}
                className={
                  item.active
                    ? className
                    : 'inline-flex min-h-9 min-w-9 items-center justify-center rounded px-3 text-sm text-muted'
                }
              >
                {label}
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
