import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildArticleDetailPageSource,
  buildArticleListPageSource,
  buildArticlesHubPageSource,
  buildFormPageSource,
  buildHomePageSource,
  buildIndexSource,
  buildLayoutSource,
  buildStaticPageSource,
} from '../../theme-import/emit-theme-page-sources';

describe('theme-import/emit-theme-page-sources — link and i18n', () => {
  /** JSX が <a> だけのときは next/link を出さない */
  it('omits unused next/link on article list and hub pages', () => {
    const listJsx = '<a href={`/articles/${article.slug}`}>{article.title}</a>';
    const hubJsx =
      '<a className="block" href={`/articles/${article.slug}`}>{article.title}</a>';

    assert.doesNotMatch(
      buildArticleListPageSource('corp', listJsx),
      /import Link from 'next\/link'/,
    );
    assert.doesNotMatch(
      buildArticlesHubPageSource('corp', hubJsx),
      /import Link from 'next\/link'/,
    );
  });

  /** JSX が Link を使うときは import する */
  it('imports next/link when article list or hub jsx uses Link', () => {
    const listJsx =
      '<Link href={`/articles/${article.slug}`}>{article.title}</Link>';
    const hubJsx =
      '<Link className="block" href={`/articles/${article.slug}`}>{article.title}</Link>';

    assert.match(
      buildArticleListPageSource('corp', listJsx),
      /import Link from 'next\/link'/,
    );
    assert.match(
      buildArticlesHubPageSource('corp', hubJsx),
      /import Link from 'next\/link'/,
    );
  });

  /** Static / hub / form で ts() があるとき preamble を付ける（未定義ランタイムを防ぐ） */
  it('emits theme ts() preamble on static hub and form pages', () => {
    const staticSrc = buildStaticPageSource(
      'folio',
      `<p>{ts('static.badge')}</p><h1>{page.title}</h1>`,
    );
    assert.match(staticSrc, /createServerThemeTranslate/);
    assert.match(staticSrc, /const ts = await createServerThemeTranslate/);
    assert.doesNotMatch(staticSrc, /createServerPublicTranslate/);

    const hubSrc = buildArticlesHubPageSource(
      'folio',
      `<p>{ts('hub.badge')}</p><h1>{title}</h1>`,
    );
    assert.match(hubSrc, /const ts = await createServerThemeTranslate/);

    const formSrc = buildFormPageSource('folio', {
      shellJsx: `<h1>{form.title}</h1><p>{ts('form.badge')}</p><FolioFormView form={form} />`,
      formViewJsx: 'form.parts.map',
    });
    assert.match(formSrc, /const ts = await createServerThemeTranslate/);
  });

  /** ts() が無い StaticPage は theme i18n import を出さない */
  it('omits theme ts preamble on static page without ts()', () => {
    const src = buildStaticPageSource(
      'folio',
      `<h1>{page.title}</h1><div dangerouslySetInnerHTML={{ __html: bodyHtml }} />`,
    );
    assert.doesNotMatch(src, /createServerThemeTranslate/);
    assert.doesNotMatch(src, /\bconst ts =/);
  });

  /** chrome.* 参照がある StaticPage は staticPageChrome を import する */
  it('emits staticPageChrome when jsx uses chrome fields', () => {
    const src = buildStaticPageSource(
      'e2e-import',
      `{chrome.eyebrow ? <p>{chrome.eyebrow}</p> : null}
<h1>{page.title}</h1>`,
    );
    assert.match(
      src,
      /import \{ staticPageChromeFromPublicPage } from '@\/themes\/_shared\/pages\/staticPageChrome'/,
    );
    assert.match(src, /const chrome = staticPageChromeFromPublicPage\(page\)/);
  });

  /** chrome 未使用なら staticPageChrome を出さない */
  it('omits staticPageChrome when jsx has no chrome fields', () => {
    const src = buildStaticPageSource('e2e-import', `<h1>{page.title}</h1>`);
    assert.doesNotMatch(src, /staticPageChromeFromPublicPage/);
  });
});

describe('theme-import/emit-theme-page-sources — article back nav', () => {
  /** hub / list で eyebrow 参照があるとき props に eyebrow を含める */
  it('destructures eyebrow on hub and article list when used', () => {
    assert.match(
      buildArticlesHubPageSource(
        'e2e-import',
        `{eyebrow ? <p>{eyebrow}</p> : null}<h1>{title}</h1>`,
      ),
      /\{ title, eyebrow, introHtml, articles }/,
    );
    assert.match(
      buildArticleListPageSource(
        'e2e-import',
        `{eyebrow ? <p>{eyebrow}</p> : null}<h1>{title}</h1>`,
      ),
      /eyebrow,/,
    );
  });

  /** eyebrow 未使用なら hub props に eyebrow を出さない */
  it('omits eyebrow prop on hub when unused', () => {
    assert.match(
      buildArticlesHubPageSource('e2e-import', `<h1>{title}</h1>`),
      /\{ title, introHtml, articles }/,
    );
    assert.doesNotMatch(
      buildArticlesHubPageSource('e2e-import', `<h1>{title}</h1>`),
      /eyebrow/,
    );
  });

  /** publicHref があるとき import と fetchPublicI18n を出す */
  it('emits publicHref import and i18n fetch when jsx uses publicHref', () => {
    const src = buildArticleListPageSource(
      'demo',
      '<Link href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}>{article.title}</Link>',
    );
    assert.match(src, /from '@\/lib\/publicHref'/);
    assert.match(src, /const publicI18n = await fetchPublicI18n/);
  });

  /** articleDetailHref があるとき listPath と articleBackNav import を出す */
  it('emits listPath binding when jsx uses articleDetailHref', () => {
    const listSrc = buildArticleListPageSource(
      'corp',
      '<Link href={articleDetailHref(article.slug, listPath)}>{article.title}</Link>',
    );
    assert.match(listSrc, /from '@\/lib\/articleBackNav'/);
    assert.match(listSrc, /const listPath = ARTICLES_PARENT_PATH/);

    const hubSrc = buildArticlesHubPageSource(
      'corp',
      '<Link href={articleDetailHref(article.slug, listPath)}>{article.title}</Link>',
    );
    assert.match(hubSrc, /articleListPathFromSlug/);
    assert.match(hubSrc, /\{ title, slug, introHtml, articles }/);
    assert.match(hubSrc, /const listPath = articleListPathFromSlug\(slug\)/);
  });

  /** listBackHref があるとき listHrefForBack を束縛する */
  it('emits listBackHref binding when jsx uses listBackHref', () => {
    const listSrc = buildArticleListPageSource(
      'corp',
      '<Link href={articleDetailHref(article.slug, listBackHref)}>{article.title}</Link>',
    );
    assert.match(listSrc, /from '@\/lib\/listBackNav'/);
    assert.match(
      listSrc,
      /const listBackHref = listHrefForBack\(listPath, articles\.currentPage\)/,
    );

    const hubSrc = buildArticlesHubPageSource(
      'corp',
      '<Link href={articleDetailHref(article.slug, listBackHref)}>{article.title}</Link>',
    );
    assert.match(
      hubSrc,
      /const listBackHref = listHrefForBack\(listPath, articles\.currentPage\)/,
    );
  });
});

describe('theme-import/emit-theme-page-sources — home teaser and layout chrome', () => {
  /** TOP（homeTeaser）は listBackHref = listPath の冗長束縛を出さない */
  it('emits single listBackHref on home teaser without listPath alias', () => {
    const src = buildHomePageSource(
      'atelier',
      '<a href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}>{article.title}</a>',
    );
    assert.match(src, /const listBackHref = ARTICLES_PARENT_PATH/);
    assert.doesNotMatch(src, /const listPath =/);
    assert.doesNotMatch(src, /listBackHref = listPath/);
    assert.doesNotMatch(src, /listHrefForBack/);
  });

  /** article-back があるとき backHref / backLabel を destructure する */
  it('destructures backHref and backLabel on article detail when used', () => {
    const src = buildArticleDetailPageSource(
      'corp',
      '<Link href={backHref}>← {backLabel}</Link><h1>{article.title}</h1>',
    );
    assert.match(src, /\{ article, backHref, backLabel }/);
    assert.match(src, /import Link from 'next\/link'/);
  });

  /** breadcrumbItems があるとき layout が SiteBreadcrumb を import する */
  it('emits breadcrumbItems and SiteBreadcrumb import on layout', () => {
    const src = buildLayoutSource(
      'demo',
      '<SiteBreadcrumb items={breadcrumbItems} className="px-4" /><main>{children}</main>',
    );
    assert.match(src, /breadcrumbItems,/);
    assert.match(
      src,
      /import \{ SiteBreadcrumb } from '@\/themes\/_shared\/breadcrumb\/SiteBreadcrumb'/,
    );
  });

  /** フッター HTML 変数があるとき layout は sanitizeHtml してから表示する */
  it('emits footer html sanitize bindings on layout', () => {
    const src = buildLayoutSource(
      'demo',
      '<footer><div dangerouslySetInnerHTML={{ __html: safeSiteFooterDescriptionHtml }} /><div dangerouslySetInnerHTML={{ __html: safeSiteFooterCopyrightHtml }} /></footer>',
    );
    assert.match(src, /import \{ sanitizeHtml } from '@\/lib\/html'/);
    assert.match(src, /export async function DemoLayout/);
    assert.match(
      src,
      /await sanitizeHtml\(settings\.siteFooterDescriptionHtml\)/,
    );
    assert.match(
      src,
      /await sanitizeHtml\(settings\.siteFooterCopyrightHtml\)/,
    );
    assert.doesNotMatch(
      src,
      /dangerouslySetInnerHTML=\{\{ __html: settings\.siteFooterDescriptionHtml/,
    );
  });

  /** layout に breadcrumbItems があるとき index が breadcrumbInLayout を立てる */
  it('sets breadcrumbInLayout on theme index when layout uses breadcrumbItems', () => {
    const src = buildIndexSource('demo', {
      'layout.shell':
        '<SiteBreadcrumb items={breadcrumbItems} /><main>{children}</main>',
    });
    assert.match(src, /breadcrumbInLayout: true/);
  });
});
