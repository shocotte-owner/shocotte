'use client';

import { adminBackHrefFromFromParam } from '@/lib/adminListBackNav';
import { LIST_BACK_FROM_QUERY } from '@/lib/listBackNav';
import { useSearchParams } from 'next/navigation';

/**
 * 編集画面の「一覧へ戻る」href（from があればそれを使う）
 *
 * @param fallback `/admin/...` 正規形
 */
export function useAdminListBackHref(fallback: string): string {
  const searchParams = useSearchParams();

  return adminBackHrefFromFromParam(
    searchParams.get(LIST_BACK_FROM_QUERY),
    fallback,
  );
}
