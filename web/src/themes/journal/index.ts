import './tokens.css';

import type { ThemePackage } from '@/themes/_shared/contracts';
import { JournalColophonFooter } from './components/JournalColophonFooter';
import { JournalLayout } from './layout';
import { JournalArticleDetailPage } from './pages/ArticleDetailPage';
import { JournalArticleListPage } from './pages/ArticleListPage';
import { JournalArticlesHubPage } from './pages/ArticlesHubPage';
import { JournalHomePage } from './pages/HomePage';
import { JournalStaticPage } from './pages/StaticPage';
import { JournalTopPage } from './pages/TopPage';
import { journalMeta } from './theme.meta';

/** journal テーマパッケージ */
export const theme: ThemePackage = {
  slug: 'journal',
  meta: journalMeta,
  Layout: JournalLayout,
  frame: {
    SiteFooter: JournalColophonFooter,
  },
  pages: {
    home: JournalHomePage,
    topPage: JournalTopPage,
    articleList: JournalArticleListPage,
    articleDetail: JournalArticleDetailPage,
    staticPage: JournalStaticPage,
    articlesHub: JournalArticlesHubPage,
  },
};
