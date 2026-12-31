/** 親の記事一覧 Page の固定 slug */
export const ARTICLES_PARENT_SLUG = 'articles';

/** 親の記事一覧 Page か（識別は slug。Wire フラグは設けない） */
export function isArticlesParentPage(page: {
  slug: string;
  pageType?: string;
}): boolean {
  if (page.slug.toLowerCase() !== ARTICLES_PARENT_SLUG) {
    return false;
  }

  if (page.pageType === undefined) {
    return true;
  }

  return page.pageType === 'articles';
}
