import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  THEME_PART_CATALOG,
  articleDetailPageExportNameFromSlug,
  articleListPageExportNameFromSlug,
  articlesHubPageExportNameFromSlug,
  formPageExportNameFromSlug,
  getThemePartById,
  getThemePartByInputFileName,
  homePageExportNameFromSlug,
  isKnownSlotForPart,
  layoutExportNameFromSlug,
  listSlotIdsForPart,
  staticPageExportNameFromSlug,
  topPageExportNameFromSlug,
} from '../../theme-import/catalog';
import { memberPageExportNameFromSlug } from '../../theme-import/catalog-member-parts';
import {
  serializeThemeCatalog,
  serializeThemeCatalogForSlug,
} from '../../theme-import/catalog-serialize';

describe('theme-import/catalog — part ids', () => {
  /** カタログは公開ページ 8 + 任意会員 5 + 任意 EC 7 の 20 部品を定義する */
  it('defines twenty theme parts in catalog', () => {
    assert.equal(THEME_PART_CATALOG.length, 20);
    assert.deepEqual(
      THEME_PART_CATALOG.map((part) => part.id),
      [
        'layout.shell',
        'page.home',
        'page.article-list',
        'page.article-detail',
        'page.static',
        'page.articles-hub',
        'page.form',
        'page.top',
        'page.member-login',
        'page.member-register',
        'page.member-forgot-password',
        'page.member-reset-password',
        'page.member-account',
        'page.ec-product-list',
        'page.ec-product-detail',
        'page.ec-cart',
        'page.ec-checkout',
        'page.ec-order-complete',
        'page.ec-order-history',
        'page.ec-order-detail',
      ],
    );
  });

  /** 入力 HTML ファイル名から部品定義を解決する */
  it('maps input file names to parts', () => {
    assert.equal(
      getThemePartByInputFileName('layout.shell.html')?.id,
      'layout.shell',
    );
    assert.equal(
      getThemePartByInputFileName('page.home.html')?.id,
      'page.home',
    );
    assert.equal(
      getThemePartByInputFileName('page.article-list.html')?.id,
      'page.article-list',
    );
    assert.equal(
      getThemePartByInputFileName('page.article-detail.html')?.id,
      'page.article-detail',
    );
    assert.equal(
      getThemePartByInputFileName('page.static.html')?.id,
      'page.static',
    );
    assert.equal(
      getThemePartByInputFileName('page.articles-hub.html')?.id,
      'page.articles-hub',
    );
    assert.equal(
      getThemePartByInputFileName('page.form.html')?.id,
      'page.form',
    );
    assert.equal(getThemePartByInputFileName('page.top.html')?.id, 'page.top');
    assert.equal(getThemePartByInputFileName('unknown.html'), undefined);
  });

  /** 会員部品の入力ファイル名を解決し、未知の会員名は拒否する */
  it('maps member part file names and rejects unknown member files', () => {
    assert.equal(
      getThemePartByInputFileName('page.member-login.html')?.id,
      'page.member-login',
    );
    assert.equal(
      getThemePartByInputFileName('page.member-account.html')?.id,
      'page.member-account',
    );
    assert.equal(
      getThemePartByInputFileName('page.member-unknown.html'),
      undefined,
    );
  });
});

describe('theme-import/catalog — slots', () => {
  /** 部品ごとに許可スロット一覧を返す */
  it('lists known slots per part', () => {
    assert.deepEqual(listSlotIdsForPart('layout.shell'), [
      'site-name',
      'nav',
      'user-menu',
      'header-extras',
      'breadcrumb',
      'children',
      'footer',
      'footer-link-columns',
      'footer-link-column',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.home'), [
      'site-title',
      'site-description',
      'articles',
      'top-html-body',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.article-list'), [
      'page-eyebrow',
      'page-title',
      'page-intro',
      'articles',
      'pagination',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.article-detail'), [
      'article-back',
      'article-title',
      'article-body',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.static'), [
      'static-eyebrow',
      'static-title',
      'static-lead',
      'static-hero-media',
      'static-body',
      'static-cta',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.articles-hub'), [
      'hub-eyebrow',
      'hub-title',
      'hub-intro',
      'hub-articles',
      'pagination',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.form'), [
      'form-eyebrow',
      'form-title',
      'form-intro',
      'form-part-row',
      'form-part-field',
      'form-view',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.top'), [
      'top-page-title',
      'top-page-body',
      'top-article-title',
      'top-article-body',
    ]);
    assert.deepEqual(listSlotIdsForPart('page.member-login'), ['form-view']);
    assert.deepEqual(listSlotIdsForPart('page.member-account'), ['form-view']);
  });

  /** 部品に属さないスロット ID は未知として扱う */
  it('rejects unknown slots for a part', () => {
    assert.equal(isKnownSlotForPart('layout.shell', 'children'), true);
    assert.equal(isKnownSlotForPart('layout.shell', 'articles'), false);
    assert.equal(isKnownSlotForPart('page.home', 'site-title'), true);
    assert.equal(isKnownSlotForPart('page.article-list', 'page-title'), true);
    assert.equal(isKnownSlotForPart('page.article-list', 'page-intro'), true);
    assert.equal(isKnownSlotForPart('page.article-list', 'site-title'), false);
    assert.equal(
      isKnownSlotForPart('page.article-detail', 'article-title'),
      true,
    );
    assert.equal(
      isKnownSlotForPart('page.article-detail', 'page-title'),
      false,
    );
    assert.equal(isKnownSlotForPart('page.static', 'static-title'), true);
    assert.equal(isKnownSlotForPart('page.static', 'article-title'), false);
    assert.equal(isKnownSlotForPart('page.articles-hub', 'hub-title'), true);
    assert.equal(isKnownSlotForPart('page.articles-hub', 'page-title'), false);
    assert.equal(isKnownSlotForPart('page.form', 'form-intro'), true);
    assert.equal(isKnownSlotForPart('page.form', 'static-title'), false);
    assert.equal(isKnownSlotForPart('page.top', 'top-page-title'), true);
    assert.equal(isKnownSlotForPart('page.top', 'hub-title'), false);
    assert.equal(isKnownSlotForPart('page.member-login', 'form-view'), true);
    assert.equal(
      isKnownSlotForPart('page.member-login', 'form-part-row'),
      false,
    );
    assert.equal(isKnownSlotForPart('page.member-account', 'articles'), false);
  });
});

describe('theme-import/catalog — exports', () => {
  /** カタログ外の部品 ID は例外にする */
  it('throws for unknown part id', () => {
    assert.throws(
      () => getThemePartById('page.unknown' as 'layout.shell'),
      /Unknown theme part id/,
    );
  });

  /** slug から export 名を導出する */
  it('derives export names from slug', () => {
    assert.equal(layoutExportNameFromSlug('my-corp'), 'MyCorpLayout');
    assert.equal(homePageExportNameFromSlug('my-corp'), 'MyCorpHomePage');
    assert.equal(
      articleListPageExportNameFromSlug('my-corp'),
      'MyCorpArticleListPage',
    );
    assert.equal(
      articleDetailPageExportNameFromSlug('my-corp'),
      'MyCorpArticleDetailPage',
    );
    assert.equal(staticPageExportNameFromSlug('my-corp'), 'MyCorpStaticPage');
    assert.equal(
      articlesHubPageExportNameFromSlug('my-corp'),
      'MyCorpArticlesHubPage',
    );
    assert.equal(formPageExportNameFromSlug('my-corp'), 'MyCorpFormPage');
    assert.equal(topPageExportNameFromSlug('my-corp'), 'MyCorpTopPage');
    assert.equal(
      memberPageExportNameFromSlug('my-corp', 'page.member-login'),
      'MyCorpMemberLoginPage',
    );
    assert.equal(layoutExportNameFromSlug('journal'), 'JournalLayout');
  });

  /** ブリーフ出力用に JSON 化可能な形へ直列化する */
  it('serializes catalog for brief export', () => {
    const json = serializeThemeCatalog();
    assert.ok(Array.isArray(json.globalConstraints));
    assert.equal(json.parts.length, 20);
    assert.equal(json.parts[0]?.inputFileName, 'layout.shell.html');
    assert.equal(json.parts[1]?.outputPath, 'pages/HomePage.tsx');
    assert.equal(json.parts[2]?.outputPath, 'pages/ArticleListPage.tsx');
    assert.equal(json.parts[3]?.outputPath, 'pages/ArticleDetailPage.tsx');
    assert.equal(json.parts[4]?.outputPath, 'pages/StaticPage.tsx');
    assert.equal(json.parts[5]?.outputPath, 'pages/ArticlesHubPage.tsx');
    assert.equal(json.parts[6]?.outputPath, 'pages/FormPage.tsx');
    assert.equal(json.parts[7]?.outputPath, 'pages/TopPage.tsx');
  });

  /** 会員部品の出力パスを JSON に含める */
  it('serializes member part output paths', () => {
    const json = serializeThemeCatalog();
    assert.equal(json.parts[8]?.outputPath, 'pages/MemberLoginPage.tsx');
    assert.equal(json.parts[12]?.outputPath, 'pages/MemberAccountPage.tsx');
  });

  /** スロット expansion を MCP 向け JSON に含める */
  it('serializes slot expansion modes for MCP', () => {
    const json = serializeThemeCatalog();
    assert.equal(json.parts[0]?.slots[0]?.expansion, 'preserve');
    const articleList = json.parts.find(
      (part) => part.id === 'page.article-list',
    );
    const articlesSlot = articleList?.slots.find(
      (slot) => slot.id === 'articles',
    );
    assert.equal(articlesSlot?.expansion, 'list-map');
    const layoutShell = json.parts.find((part) => part.id === 'layout.shell');
    const navSlot = layoutShell?.slots.find((slot) => slot.id === 'nav');
    assert.equal(navSlot?.expansion, 'list-map');
    const userMenuSlot = layoutShell?.slots.find(
      (slot) => slot.id === 'user-menu',
    );
    assert.equal(userMenuSlot?.expansion, 'dynamic-inner');
  });

  /** MCP 変換コンテキスト用は theme-{{slug}} を実 slug に展開する */
  it('serializes catalog for slug with resolved theme scope constraint', () => {
    const json = serializeThemeCatalogForSlug('corp');
    const layoutConstraints = json.parts.find(
      (part) => part.id === 'layout.shell',
    )?.htmlConstraints;

    assert.ok(layoutConstraints?.some((text) => text.includes('theme-corp')));
    assert.ok(
      !layoutConstraints?.some((text) => text.includes('theme-{{slug}}')),
    );
  });

  /** MCP カタログに i18n 契約と requiredLocales を含める */
  it('serializes i18n catalog metadata for MCP', () => {
    const json = serializeThemeCatalog();

    assert.deepEqual(json.requiredLocales, ['en', 'ja']);
    assert.equal(json.i18nKeys.attr, 'data-shocotte-i18n-key');
    assert.equal(json.manifestI18n.strings.length > 0, true);
    assert.equal(json.manifestI18n.topSections.length > 0, true);
  });
});
