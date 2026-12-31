import type { AdminPageRow } from '@/components/admin/PageAdminList';
import { apiGet } from '@/lib/browserClient';
import { withListQuery } from '@/lib/pagination';
import type { Paginated } from '@/lib/types';

/** 公開済み固定ページの選択 1 件 */
export type PublishedPageOption = {
  id: number;
  slug: string;
  title: string;
};

/** 管理 pages 一覧から公開済みページを集める */
export async function fetchPublishedPageOptions(): Promise<
  PublishedPageOption[]
> {
  const perPage = 50;
  const first = await apiGet<Paginated<AdminPageRow>>(
    withListQuery(
      '/admin/pages',
      { perPage: String(perPage), status: 'published' },
      1,
    ),
  );
  const rows = [...first.data];
  const lastPage = Math.max(1, first.lastPage);
  const maxPages = Math.min(lastPage, 20);

  for (let page = 2; page <= maxPages; page += 1) {
    const res = await apiGet<Paginated<AdminPageRow>>(
      withListQuery(
        '/admin/pages',
        { perPage: String(perPage), status: 'published' },
        page,
      ),
    );
    rows.push(...res.data);
  }

  return rows
    .filter((row) => row.status === 'published' && row.slug.trim() !== '')
    .map((row) => ({
      id: row.id,
      slug: row.slug.trim(),
      title: row.title,
    }));
}
