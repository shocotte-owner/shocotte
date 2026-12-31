import './tokens.css';

import type { ThemePackage } from '@/themes/_shared/contracts';
import { DefaultLayout } from './layout';
import { DefaultArticleDetailPage } from './pages/ArticleDetailPage';
import { DefaultArticleListPage } from './pages/ArticleListPage';
import { DefaultHomePage } from './pages/HomePage';
import { DefaultStaticPage } from './pages/StaticPage';
import { DefaultTopPage } from './pages/TopPage';
import { defaultMeta } from './theme.meta';

/** default テーマパッケージ（同梱手書き・GeneratePress 系のシンプル汎用） */
export const theme: ThemePackage = {
  slug: 'default',
  meta: defaultMeta,
  Layout: DefaultLayout,
  pages: {
    home: DefaultHomePage,
    topPage: DefaultTopPage,
    articleList: DefaultArticleListPage,
    articleDetail: DefaultArticleDetailPage,
    staticPage: DefaultStaticPage,
  },
};
