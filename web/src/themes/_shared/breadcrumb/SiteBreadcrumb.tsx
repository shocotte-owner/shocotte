'use client';

/**
 * 公開パンくず UI。layout 配置時もクライアント遷移で URL に追従する
 */
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import type { BreadcrumbItem } from '@/lib/breadcrumb';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { BreadcrumbJsonLd } from './BreadcrumbJsonLd';
import { resolvePublicBreadcrumbAction } from './resolvePublicBreadcrumbAction';

/**
 * パンくずのマークアップ
 *
 * @param items     items（null／空なら非描画）
 * @param className nav class
 */
function SiteBreadcrumbMarkup({
  items,
  className,
}: {
  items: BreadcrumbItem[] | null | undefined;
  className?: string;
}) {
  if (items === null || items === undefined || items.length === 0) {
    return null;
  }

  return (
    <>
      <BreadcrumbJsonLd items={items} />
      <nav
        aria-label='Breadcrumb'
        className={className ?? 'w-full px-4 pt-4 text-left sm:px-6 lg:px-8'}
        data-shocotte-breadcrumb=''
      >
        <ol className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted'>
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <li
                key={`${item.label}-${index}`}
                className='flex items-center gap-x-2'
              >
                {index > 0 ? (
                  <span aria-hidden='true' className='text-muted/70'>
                    /
                  </span>
                ) : null}
                {isLast || item.href === undefined || item.href === '' ? (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={isLast ? 'text-foreground' : undefined}
                  >
                    {item.label}
                  </span>
                ) : (
                  <LocalizedPublicLink
                    href={item.href}
                    className='transition-colors hover:text-foreground'
                  >
                    {item.label}
                  </LocalizedPublicLink>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

/**
 * searchParams 購読付き。Suspense 配下で使う
 *
 * @param items     初回 SSR の items
 * @param className nav class
 */
function SiteBreadcrumbInner({
  items: initialItems,
  className,
}: {
  items: BreadcrumbItem[] | null | undefined;
  className?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey =
    searchParams.toString() === '' ? '' : `?${searchParams.toString()}`;
  const [items, setItems] = useState<BreadcrumbItem[] | null | undefined>(
    initialItems,
  );

  useEffect(() => {
    let cancelled = false;
    void resolvePublicBreadcrumbAction(pathname, searchKey).then((next) => {
      if (!cancelled) {
        setItems(next);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pathname, searchKey]);

  return <SiteBreadcrumbMarkup items={items} className={className} />;
}

/**
 * パンくずを描画する。items が null／空なら何も出さない。
 * layout に置いても pathname 変化で取り直す（layout 自体は遷移で再描画されない）
 *
 * @param items     組み立て済み items（OFF 時は null。初回 SSR のヒント）
 * @param className テーマが渡す nav class（省略時は製品既定）
 */
export function SiteBreadcrumb({
  items,
  className,
}: {
  items: BreadcrumbItem[] | null | undefined;
  className?: string;
}) {
  return (
    <Suspense
      fallback={<SiteBreadcrumbMarkup items={items} className={className} />}
    >
      <SiteBreadcrumbInner items={items} className={className} />
    </Suspense>
  );
}
