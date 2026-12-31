import { EMPTY_ARTICLE_PAGINATOR } from '@/lib/paginatedArticles';
import type { TopPageProps } from '../contracts';
import { HomePage } from './HomePage';

/** TOP ページ（セクション列を HomePage へ渡す） */
export async function TopPage(props: TopPageProps) {
  return (
    <HomePage
      settings={{
        siteName: props.siteName,
        siteDescription: props.siteDescription ?? '',
      }}
      articles={props.articles ?? EMPTY_ARTICLE_PAGINATOR}
      sections={props.sections}
    />
  );
}
