/**
 * page.article-list / page.articles-hub スロット定義
 */
import type { ThemePartSlotDefinition } from './catalog-part-slots';

/** page.article-list 向けスロット */
export const PAGE_ARTICLE_LIST_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'page-eyebrow',
    description: '記事一覧のタイトル上ラベル（CMS eyebrow。空は非表示）',
    expansion: 'dynamic-inner',
    jsxExpression: '{eyebrow}',
    requiredInInput: false,
    omitWhenExpression: 'eyebrow',
  },
  {
    id: 'page-title',
    description: '記事一覧の見出し（CMS 親 Page の title）',
    expansion: 'dynamic-inner',
    jsxExpression: '{title}',
    requiredInInput: false,
  },
  {
    id: 'page-intro',
    description: '記事一覧の intro（sanitizeHtml 済み introBodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'introBodyHtml',
    requiredInInput: false,
  },
  {
    id: 'articles',
    description: '記事一覧（articles.data を map）',
    expansion: 'list-map',
    // language=JSX
    jsxExpression: `<ul className="space-y-3">
  {articles.data.map((article) => (
    <li key={article.id} className="border-b border-border pb-2">
      <Link
        href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}
        className="text-accent hover:underline"
      >
        {article.title}
      </Link>
      {article.excerpt ? (
        <p className="text-sm text-muted">{article.excerpt}</p>
      ) : null}
    </li>
  ))}
</ul>`,
    requiredInInput: false,
  },
  {
    id: 'pagination',
    description:
      'ページ送り（必須。見た目 class は部品 HTML。中身は製品 PublicPagination。lastPage が 1 以下なら非表示。page.home の articles 枠には付けない）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<PublicPagination listPath={listPath} paginator={articles} locale={publicI18n} t={t} />',
    requiredInInput: true,
  },
];

/** page.articles-hub 向けスロット */
export const PAGE_ARTICLES_HUB_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'hub-eyebrow',
    description: '記事ハブのタイトル上ラベル（CMS eyebrow。空は非表示）',
    expansion: 'dynamic-inner',
    jsxExpression: '{eyebrow}',
    requiredInInput: false,
    omitWhenExpression: 'eyebrow',
  },
  {
    id: 'hub-title',
    description: '記事ハブの見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{title}',
    requiredInInput: false,
  },
  {
    id: 'hub-intro',
    description: '記事ハブの intro（sanitizeHtml 済み introBodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'introBodyHtml',
    requiredInInput: false,
  },
  {
    id: 'hub-articles',
    description: '記事ハブの記事一覧（articles.data を map）',
    expansion: 'list-map',
    // language=JSX
    jsxExpression: `<>
<ul className="divide-y divide-border">
  {articles.data.map((article) => (
    <li key={article.id} className="py-4 first:pt-0">
      <Link
        href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}
        className="text-lg font-medium text-accent hover:underline"
      >
        {article.title}
      </Link>
      {article.excerpt ? (
        <p className="mt-1 text-sm text-muted">{article.excerpt}</p>
      ) : null}
    </li>
  ))}
</ul>
{articles.data.length === 0 ? (
  <p className="text-sm text-muted">{t('ui.articles.empty')}</p>
) : null}
</>`,
    requiredInInput: false,
  },
  {
    id: 'pagination',
    description:
      'ページ送り（必須。見た目 class は部品 HTML。中身は製品 PublicPagination。lastPage が 1 以下なら非表示。page.home の articles 枠には付けない）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<PublicPagination listPath={listPath} paginator={articles} locale={publicI18n} t={t} />',
    requiredInInput: true,
  },
];
