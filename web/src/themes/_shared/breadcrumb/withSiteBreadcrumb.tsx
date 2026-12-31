/**
 * 公開パンくずのページ側ヘルパ（Server Component から利用）
 */
import type { BreadcrumbItem } from '@/lib/breadcrumb';
import type { ReactElement } from 'react';
import { SiteBreadcrumb } from './SiteBreadcrumb';

/**
 * パンくず＋ページ本体を並べる
 *
 * @param page  テーマページ
 * @param items パンくず（null なら page のみ）
 */
export function withSiteBreadcrumb(
  page: ReactElement,
  items: BreadcrumbItem[] | null,
): ReactElement {
  if (items === null || items.length === 0) {
    return page;
  }

  return (
    <>
      <SiteBreadcrumb items={items} />
      {page}
    </>
  );
}

/**
 * layout がパンくずを持つテーマでは page のみ返す（二重描画を避ける）
 *
 * @param page               テーマページ
 * @param items              パンくず
 * @param breadcrumbInLayout テーマが layout で描画するか
 */
export function applySiteBreadcrumb(
  page: ReactElement,
  items: BreadcrumbItem[] | null,
  breadcrumbInLayout: boolean | undefined,
): ReactElement {
  if (breadcrumbInLayout === true) {
    return page;
  }

  return withSiteBreadcrumb(page, items);
}
