/**
 * 公開 SEO alternates — locale 展開の否定形
 */
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import {
  applyPublicListPageToSeo,
  buildPublicSeoAlternates,
  expandPublicSeoPaths,
} from '@/lib/publicSeoAlternates';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const JA_PRIMARY: PublicI18nPayload = {
  locale: 'ja',
  i18nEnabled: true,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [
    { code: 'ja', label: '日本語' },
    { code: 'en', label: 'English' },
  ],
};

const EN_VISITOR: PublicI18nPayload = {
  ...JA_PRIMARY,
  locale: 'en',
};

describe('buildPublicSeoAlternates', () => {
  /** i18n OFF では hreflang を出さない */
  it('does not emit languages when i18n is disabled', () => {
    const seo = buildPublicSeoAlternates('/about', {
      ...JA_PRIMARY,
      i18nEnabled: false,
    });

    assert.equal(seo.canonical, '/about');
    assert.equal(seo.languages, undefined);
  });

  /** 主言語訪問者の canonical は無印 */
  it('keeps the bare canonical for the primary locale visitor', () => {
    const seo = buildPublicSeoAlternates('/about', JA_PRIMARY);

    assert.equal(seo.canonical, '/about');
    assert.deepEqual(seo.languages, {
      ja: '/about',
      en: '/en/about',
      'x-default': '/about',
    });
  });

  /** 非主言語訪問者の canonical はプレフィックス付き */
  it('prefixes canonical for a non-primary visitor locale', () => {
    const seo = buildPublicSeoAlternates('/articles', EN_VISITOR);

    assert.equal(seo.canonical, '/en/articles');
    assert.equal(seo.languages?.en, '/en/articles');
    assert.equal(seo.languages?.ja, '/articles');
  });

  /** 主言語プレフィックス URL は hreflang に載せない */
  it('does not emit a primary-locale prefixed hreflang entry', () => {
    const seo = buildPublicSeoAlternates('/insights', EN_VISITOR);

    assert.equal(
      Object.values(seo.languages ?? {}).includes('/ja/insights'),
      false,
    );
  });

  /** query は canonical に含めない */
  it('does not include query in canonical', () => {
    const seo = buildPublicSeoAlternates('/articles/foo', EN_VISITOR);

    assert.equal(seo.canonical, '/en/articles/foo');
    assert.equal(seo.canonical.includes('?'), false);
    assert.equal(seo.canonical.includes('from='), false);
  });
});

describe('applyPublicListPageToSeo', () => {
  /** 先頭ページはクエリ無しのまま */
  it('leaves page 1 without a page query', () => {
    const seo = applyPublicListPageToSeo(
      buildPublicSeoAlternates('/articles', EN_VISITOR),
      1,
    );

    assert.equal(seo.canonical, '/en/articles');
    assert.equal(seo.languages?.ja, '/articles');
    assert.equal(seo.languages?.en, '/en/articles');
    assert.equal(seo.canonical.includes('?'), false);
  });

  /** 2 ページ目は canonical と各 hreflang に同じ page を付ける */
  it('appends page to canonical and every hreflang from page 2', () => {
    const seo = applyPublicListPageToSeo(
      buildPublicSeoAlternates('/articles', EN_VISITOR),
      2,
    );

    assert.equal(seo.canonical, '/en/articles?page=2');
    assert.equal(seo.languages?.ja, '/articles?page=2');
    assert.equal(seo.languages?.en, '/en/articles?page=2');
    assert.equal(seo.languages?.['x-default'], '/articles?page=2');
  });

  /** 未指定・1 未満はクエリを付けない */
  it('does not append a page query when page is omitted or below 2', () => {
    const bare = buildPublicSeoAlternates('/news', {
      ...JA_PRIMARY,
      i18nEnabled: false,
    });

    assert.equal(applyPublicListPageToSeo(bare).canonical, '/news');
    assert.equal(applyPublicListPageToSeo(bare, 0).canonical, '/news');
    assert.equal(applyPublicListPageToSeo(bare, 1.5).canonical, '/news');
    assert.equal(
      applyPublicListPageToSeo(bare, 1).canonical.includes('?'),
      false,
    );
  });
});

describe('expandPublicSeoPaths', () => {
  /** sitemap 用に主言語無印 + ほか locale を列挙する */
  it('expands bare paths for each available locale', () => {
    assert.deepEqual(expandPublicSeoPaths('/about', JA_PRIMARY), [
      '/about',
      '/en/about',
    ]);
  });

  /** i18n OFF では 1 行だけ */
  it('returns a single bare path when i18n is disabled', () => {
    assert.deepEqual(
      expandPublicSeoPaths('/articles', { ...JA_PRIMARY, i18nEnabled: false }),
      ['/articles'],
    );
  });

  /** TOP は主言語 / と非主言語 /{locale} */
  it('expands the home path without double slashes', () => {
    assert.deepEqual(expandPublicSeoPaths('/', JA_PRIMARY), ['/', '/en']);
  });
});
