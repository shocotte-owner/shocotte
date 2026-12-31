import { ArticleDetailPage } from './ArticleDetailPage';
import { ArticleListPage } from './ArticleListPage';
import { ArticlesHubPage } from './ArticlesHubPage';
import { FormPage } from './FormPage';
import { HomePage } from './HomePage';
import { StaticPage } from './StaticPage';
import { TopPage } from './TopPage';

/** テーマ未指定ページのフォールバック */
export const defaultPages = {
  home: HomePage,
  topPage: TopPage,
  articleList: ArticleListPage,
  articleDetail: ArticleDetailPage,
  staticPage: StaticPage,
  articlesHub: ArticlesHubPage,
  formPage: FormPage,
};
