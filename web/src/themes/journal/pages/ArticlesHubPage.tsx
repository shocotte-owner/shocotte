import { articleListPathFromSlug } from '@/lib/articleBackNav';
import { sanitizeHtml } from '@/lib/html';
import { listHrefForBack } from '@/lib/listBackNav';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { ArticlesHubProps } from '@/themes/_shared/contracts';
import { PublicPagination } from '@/themes/_shared/PublicPagination';
import { JournalArticleList } from '../components/ArticleList';
import { JournalPageIntro } from '../components/PageIntro';
import { journalPageStackClass, journalProseRuleClass } from '../shell';

/** journal テーマの記事一覧ハブ（カテゴリ別固定ページ） */
export async function JournalArticlesHubPage({
  title,
  slug,
  eyebrow,
  introHtml,
  articles,
}: ArticlesHubProps) {
  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
  const i18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(i18n);
  const listPath = articleListPathFromSlug(slug);
  const listBackHref = listHrefForBack(listPath, articles.currentPage);

  return (
    <div className={journalPageStackClass}>
      <JournalPageIntro
        eyebrow={eyebrow ?? undefined}
        title={title}
        description={t('ui.articles.count', { count: articles.total })}
      />
      {introBodyHtml ? (
        <div
          className={`journal-prose prose-theme max-w-none text-muted ${journalProseRuleClass}`}
          dangerouslySetInnerHTML={{ __html: introBodyHtml }}
        />
      ) : null}
      <JournalArticleList
        articles={articles.data}
        listPath={listBackHref}
        locale={i18n.locale}
        fallbackLocale={i18n.fallbackLocale}
        primaryLocale={i18n.primaryLocale}
        hrefLocale={i18n}
      />
      <PublicPagination
        listPath={listPath}
        paginator={articles}
        locale={i18n}
        t={t}
      />
    </div>
  );
}
