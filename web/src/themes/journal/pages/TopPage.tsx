import { EMPTY_ARTICLE_PAGINATOR } from '@/lib/paginatedArticles';
import type { TopPageProps } from '@/themes/_shared/contracts';
import { JournalHomePage } from './HomePage';

/** journal テーマの TOP ページ */
export async function JournalTopPage(props: TopPageProps) {
  return (
    <JournalHomePage
      settings={{
        siteName: props.siteName,
        siteDescription: props.siteDescription ?? '',
      }}
      articles={props.articles ?? EMPTY_ARTICLE_PAGINATOR}
      sections={props.sections}
    />
  );
}
