import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import {
  metadataFromArticleList,
  metadataFromArticlesHub,
} from '@/themes/_shared/metadata/publicMetadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const settings: SiteSettings = { siteName: 'Demo Site' };

const EN_VISITOR: PublicI18nPayload = {
  locale: 'en',
  i18nEnabled: true,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [
    { code: 'ja', label: '日本語' },
    { code: 'en', label: 'English' },
  ],
};

describe('metadataFromArticleList — parent Page SEO', () => {
  /** 親 Page の metaTitle を優先する */
  it('prefers page meta title over page title', () => {
    const metadata = metadataFromArticleList(
      {
        title: '記事一覧',
        introHtml: '<p>導入</p>',
        metaTitle: '検索用一覧',
        metaDescription: null,
      },
      settings,
    );

    assert.equal(metadata.title, '検索用一覧 | Demo Site');
  });

  /** meta が空のときは title / intro を使う */
  it('falls back to title and intro plain text', () => {
    const metadata = metadataFromArticleList(
      {
        title: '記事一覧',
        introHtml: '<p>公開中の記事です</p>',
        metaTitle: null,
        metaDescription: null,
      },
      settings,
    );

    assert.equal(metadata.title, '記事一覧 | Demo Site');
    assert.equal(metadata.description, '公開中の記事です');
  });

  /** i18n OFF 時は無印 canonical のみ */
  it('uses bare /articles as canonical when i18n is off', () => {
    const metadata = metadataFromArticleList(
      {
        title: '記事一覧',
        introHtml: '',
      },
      settings,
    );
    const alternates = metadata.alternates as
      { canonical?: string; languages?: Record<string, string> } | undefined;

    assert.equal(alternates?.canonical, '/articles');
    assert.equal(alternates?.languages, undefined);
  });

  /** en 訪問者は canonical と hreflang を locale 展開する */
  it('localizes canonical and hreflang for a non-primary visitor', () => {
    const metadata = metadataFromArticleList(
      {
        title: '記事一覧',
        introHtml: '',
      },
      settings,
      EN_VISITOR,
    );
    const alternates = metadata.alternates as
      { canonical?: string; languages?: Record<string, string> } | undefined;

    assert.equal(alternates?.canonical, '/en/articles');
    assert.equal(alternates?.languages?.ja, '/articles');
    assert.equal(alternates?.languages?.en, '/en/articles');
    assert.equal(alternates?.languages?.['x-default'], '/articles');
  });
});

describe('metadataFromArticleList — list page canonical', () => {
  const list = {
    title: '記事一覧',
    introHtml: '',
  };

  /**
   * alternates を読む
   *
   * @param metadata 生成結果
   */
  function alternatesOf(metadata: { alternates?: unknown }): {
    canonical?: string;
    languages?: Record<string, string>;
  } {
    return metadata.alternates as {
      canonical?: string;
      languages?: Record<string, string>;
    };
  }

  /** 未指定と 1 は /articles のまま */
  it('keeps /articles when page is omitted or 1', () => {
    assert.equal(
      alternatesOf(metadataFromArticleList(list, settings)).canonical,
      '/articles',
    );
    assert.equal(
      alternatesOf(metadataFromArticleList(list, settings, undefined, 1))
        .canonical,
      '/articles',
    );
  });

  /** 2 ページ目は先頭を指さない */
  it('points page 2 at /articles?page=2', () => {
    const alternates = alternatesOf(
      metadataFromArticleList(list, settings, undefined, 2),
    );

    assert.equal(alternates.canonical, '/articles?page=2');
    assert.notEqual(alternates.canonical, '/articles');
  });

  /** en の 2 ページ目は各言語の 2 ページ目を指す */
  it('localizes page 2 canonical and hreflang', () => {
    const alternates = alternatesOf(
      metadataFromArticleList(list, settings, EN_VISITOR, 2),
    );

    assert.equal(alternates.canonical, '/en/articles?page=2');
    assert.equal(alternates.languages?.ja, '/articles?page=2');
    assert.equal(alternates.languages?.en, '/en/articles?page=2');
    assert.equal(alternates.languages?.['x-default'], '/articles?page=2');
  });
});

describe('metadataFromArticlesHub — list page canonical', () => {
  const hub = {
    title: '製品',
    slug: 'products',
    introHtml: '',
  };

  /** 未指定と 1 は slug のみ */
  it('keeps the hub path when page is omitted or 1', () => {
    const first = metadataFromArticlesHub(hub, settings);
    const pageOne = metadataFromArticlesHub(hub, settings, undefined, 1);
    const firstAlternates = first.alternates as { canonical?: string };
    const pageOneAlternates = pageOne.alternates as { canonical?: string };

    assert.equal(firstAlternates.canonical, '/products');
    assert.equal(pageOneAlternates.canonical, '/products');
  });

  /** 2 ページ目はハブ先頭を指さない */
  it('points hub page 2 at the paged hub path', () => {
    const metadata = metadataFromArticlesHub(hub, settings, EN_VISITOR, 3);
    const alternates = metadata.alternates as {
      canonical?: string;
      languages?: Record<string, string>;
    };

    assert.equal(alternates.canonical, '/en/products?page=3');
    assert.equal(alternates.languages?.ja, '/products?page=3');
    assert.notEqual(alternates.canonical, '/products');
    assert.notEqual(alternates.canonical, '/en/products');
  });
});
