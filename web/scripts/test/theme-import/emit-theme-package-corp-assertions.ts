import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * corp emit: inline footer と記事一覧 i18n を検証する
 *
 * @param themeDir emit 先テーマディレクトリ
 */
export function assertCorpLayoutAndArticleList(themeDir: string): void {
  const layoutSource = readFileSync(join(themeDir, 'layout.tsx'), 'utf8');
  assert.doesNotMatch(layoutSource, /<SiteFooter[\s/>]/);
  assert.doesNotMatch(layoutSource, /<SiteNav[\s>/]/);
  assert.doesNotMatch(layoutSource, /const \{ SiteNav/);
  assert.match(
    layoutSource,
    /ImportedSiteNav[\s\S]*from '@\/themes\/_shared\/frame\/ImportedSiteNav'/,
  );
  assert.match(
    layoutSource,
    /<ImportedSiteNav[\s\S]*className=['"]hidden items-center gap-8 md:flex['"]/,
  );
  assert.doesNotMatch(
    layoutSource,
    /<nav className=['"]hidden items-center gap-8 md:flex['"]>/,
  );
  assert.match(layoutSource, /<div className=['"]flex shrink-0 items-center/);
  assert.match(layoutSource, /\{headerExtras}/);
  assert.match(layoutSource, /<SiteUserMenu[\s\S]*user=\{session\.user}/);
  assert.match(layoutSource, /whitespace-nowrap text-sm text-muted/);
  assert.match(
    layoutSource,
    /<footer className=['"]border-t border-border py-10['"]>/,
  );
  assert.match(layoutSource, /settings\.siteFooterDescriptionHtml/);
  assert.match(
    layoutSource,
    /await sanitizeHtml\(settings\.siteFooterDescriptionHtml\)/,
  );
  assert.match(layoutSource, /safeSiteFooterDescriptionHtml/);
  assert.doesNotMatch(
    layoutSource,
    /dangerouslySetInnerHTML=\{\{ __html: settings\.siteFooterDescriptionHtml/,
  );
  assert.match(layoutSource, /footerLinkColumns\.map/);
  assert.match(
    layoutSource,
    /parseFooterLinkColumns[\s\S]*filterPublicFooterLinkColumns/,
  );
  assert.match(layoutSource, /from '\.\/cms-html-source'/);
  assert.match(layoutSource, /void cmsHtmlSource/);

  const articleListSource = readFileSync(
    join(themeDir, 'pages/ArticleListPage.tsx'),
    'utf8',
  );
  assert.match(articleListSource, /export async function CorpArticleListPage/);
  assert.match(articleListSource, /\{ts\('articleList\.badge'\)}/);
  assert.match(articleListSource, /\{title}/);
  assert.match(
    articleListSource,
    /dangerouslySetInnerHTML=\{\{ __html: introBodyHtml }}/,
  );
  assert.doesNotMatch(articleListSource, /articleList\.title/);
  assert.doesNotMatch(articleListSource, /articleList\.lead/);
  assert.match(articleListSource, /\{t\('ui\.articles\.readMore'\)}/);
  assert.doesNotMatch(articleListSource, /お知らせ一覧/);
  assert.match(articleListSource, /key=\{article\.id}/);
  assert.match(
    articleListSource,
    /formatPublishedDate\(\s*article\.publishedAt,\s*publishedDatePatternsWithDefaults\(\s*['"]YYYY\.MM\.DD['"],\s*publicI18n\.primaryLocale/,
  );
  assert.match(articleListSource, /publishedDatePatternsWithDefaults/);
  assert.match(
    articleListSource,
    /formatPublishedDate,\s*publishedDatePatternsWithDefaults/,
  );
  assert.match(articleListSource, /from '@\/lib\/formatPublishedDate'/);
  assert.match(articleListSource, /fetchPublicI18n/);
  assert.match(articleListSource, /\{article\.title}/);
  assert.match(articleListSource, /\{article\.excerpt}/);
  assert.match(articleListSource, /className=['"]group py-6['"]/);
  assert.doesNotMatch(articleListSource, /import Link from 'next\/link'/);
}
