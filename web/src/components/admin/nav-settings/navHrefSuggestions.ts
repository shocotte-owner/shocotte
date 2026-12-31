import type { AdminPageRow } from '@/components/admin/PageAdminList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { apiGet } from '@/lib/browserClient';
import { withListQuery } from '@/lib/pagination';
import type { Paginated } from '@/lib/types';
import { match } from 'ts-pattern';

/** ナビ URL サジェスト 1 件 */
export type NavHrefSuggestion = {
  href: string;
  label: string;
};

/** datalist の共有 id */
export const NAV_HREF_SUGGESTIONS_LIST_ID = 'nav-href-suggestions';

/** 固定パス候補（トップ・記事一覧） */
export function buildStaticNavHrefSuggestions(
  t: AdminTranslateFn,
): NavHrefSuggestion[] {
  return [
    { href: '/', label: t('ui.settings.navSuggestHome') },
    { href: '/articles', label: t('ui.settings.navSuggestArticles') },
  ];
}

/** 固定ページ行から公開パス候補を作る */
export function pageRowToSuggestion(
  row: Pick<AdminPageRow, 'title' | 'slug' | 'pageType'>,
): NavHrefSuggestion | null {
  const slug = row.slug.trim();
  if (slug === '') {
    return null;
  }

  const href = match(row.pageType)
    .with('form', () => `/forms/${slug}`)
    .with('normal', () => `/${slug}`)
    .with('articles', () => `/${slug}`)
    .otherwise(() => `/${slug}`);

  return { href, label: row.title };
}

/** href で重複を除く */
function uniqueByHref(items: NavHrefSuggestion[]): NavHrefSuggestion[] {
  const seen = new Set<string>();
  const result: NavHrefSuggestion[] = [];
  for (const item of items) {
    if (seen.has(item.href)) {
      continue;
    }
    seen.add(item.href);
    result.push(item);
  }
  return result;
}

/** 管理 pages 一覧を全ページ取得して候補に載せる */
async function fetchAllPageSuggestions(): Promise<NavHrefSuggestion[]> {
  const perPage = 50;
  const first = await apiGet<Paginated<AdminPageRow>>(
    withListQuery('/admin/pages', { perPage: String(perPage) }, 1),
  );
  const rows = [...first.data];
  const lastPage = Math.max(1, first.lastPage);
  const maxPages = Math.min(lastPage, 20);

  for (let page = 2; page <= maxPages; page += 1) {
    const res = await apiGet<Paginated<AdminPageRow>>(
      withListQuery('/admin/pages', { perPage: String(perPage) }, page),
    );
    rows.push(...res.data);
  }

  return rows
    .map((row) => pageRowToSuggestion(row))
    .filter((item): item is NavHrefSuggestion => item !== null);
}

/**
 * ナビ URL サジェストを組み立てる（固定 + 固定ページ）。
 * pages API 失敗時は固定候補のみ返す。
 */
export async function loadNavHrefSuggestions(
  t: AdminTranslateFn,
): Promise<NavHrefSuggestion[]> {
  const staticItems = buildStaticNavHrefSuggestions(t);
  try {
    const pageItems = await fetchAllPageSuggestions();
    return uniqueByHref([...staticItems, ...pageItems]);
  } catch {
    return staticItems;
  }
}
