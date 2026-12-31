import { EMPTY_ARTICLE_PAGINATOR } from '@/lib/paginatedArticles';
import type { TopPageProps } from '@/themes/_shared/contracts';
import { DefaultHomePage } from './HomePage';

/** default テーマの TOP ページ */
export async function DefaultTopPage(props: TopPageProps) {
  return (
    <DefaultHomePage
      settings={{
        siteName: props.siteName,
        siteDescription: props.siteDescription ?? '',
      }}
      articles={props.articles ?? EMPTY_ARTICLE_PAGINATOR}
      sections={props.sections}
    />
  );
}
