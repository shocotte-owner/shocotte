/**
 * ハブが en のとき、記事詳細 href と戻る href が公開 page に届く
 */
import {
  ARTICLE_BACK_FROM_QUERY,
  articleDetailHref,
  normalizeArticleBackFromPath,
} from '@/lib/articleBackNav';
import { localizePublicHtmlHrefs } from '@/lib/html/localizePublicHtmlHrefs';
import {
  resolveLocaleMiddlewareRewriteTo,
  resolveMiddlewareDecision,
} from '@/lib/middlewareLogic';
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { localeSwitchPath } from '@/lib/publicLocalePath';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import { expandPublicSeoPaths } from '@/lib/publicSeoAlternates';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const ROUTING: PublicLocaleRoutingConfig = {
  i18nEnabled: true,
  primaryLocale: 'ja',
  availableLocales: ['ja', 'en'],
};

const EN: PublicHrefLocale = {
  locale: 'en',
  primaryLocale: 'ja',
  i18nEnabled: true,
  availableLocales: ['ja', 'en'],
};

const SEO_I18N: PublicI18nPayload = {
  locale: 'en',
  i18nEnabled: true,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [
    { code: 'ja', label: '日本語' },
    { code: 'en', label: 'English' },
  ],
};

/**
 * href から pathname だけ取る
 *
 * @param href path + 任意の query / hash
 */
function pathnameOf(href: string): string {
  return href.split(/[?#]/, 1)[0] ?? href;
}

/**
 * 公開 URL が 404 / 主言語 301 にならず page に届くか
 *
 * @param pathname   ブラウザ pathname
 * @param expectedTo rewrite 先。無印のファイルルートは null（next）
 */
function assertReachesPage(pathname: string, expectedTo: string | null): void {
  const decision = resolveMiddlewareDecision(pathname, 'admin', ROUTING);
  assert.notEqual(decision.kind, 'notFound');
  assert.notEqual(decision.kind, 'redirect');
  assert.equal(
    resolveLocaleMiddlewareRewriteTo(pathname, 'admin', ROUTING),
    expectedTo,
  );
}

describe('hub en article href reaches the page and back', () => {
  /** ハブからの詳細 href は path だけ en、from は無印、ファイルルートへ届く */
  it('builds a prefixed detail href that rewrites to the file route', () => {
    const href = publicHref(
      articleDetailHref('winter-reading-room', '/insights'),
      EN,
    );

    assert.equal(
      href,
      `/en/articles/winter-reading-room?${ARTICLE_BACK_FROM_QUERY}=%2Finsights`,
    );

    const from = new URLSearchParams(href.split('?')[1] ?? '').get(
      ARTICLE_BACK_FROM_QUERY,
    );
    assert.equal(from, '/insights');
    assert.equal(from?.startsWith('/en'), false);

    assertReachesPage(pathnameOf(href), '/articles/winter-reading-room');
  });

  /** 戻る表示は /en/insights で、resolve ハブへ届く */
  it('prefixes the back href and rewrites the hub to resolve', () => {
    const from = normalizeArticleBackFromPath('/insights');
    assert.equal(from, '/insights');

    const backHref = publicHref(from ?? '', EN);
    assert.equal(backHref, '/en/insights');
    assertReachesPage(backHref, '/resolve/insights');
  });

  /** from に locale を付けた値は戻り先として拒否する */
  it('rejects a locale-prefixed from query', () => {
    assert.equal(normalizeArticleBackFromPath('/en/insights'), null);
  });

  /** 言語切替の無印と /en はどちらもハブ page に届く */
  it('reaches the hub after switching locales either way', () => {
    const toEn = localeSwitchPath({
      pathname: '/insights',
      targetLocale: 'en',
      primaryLocale: 'ja',
      availableLocales: ROUTING.availableLocales,
    });
    const toJa = localeSwitchPath({
      pathname: '/en/insights',
      targetLocale: 'ja',
      primaryLocale: 'ja',
      availableLocales: ROUTING.availableLocales,
    });

    assert.equal(toEn, '/en/insights');
    assert.equal(toJa, '/insights');
    assertReachesPage(toEn, '/resolve/insights');
    assertReachesPage(toJa, '/resolve/insights');
  });

  /** sitemap の locale 展開 URL が 404 にならない */
  it('keeps sitemap locale expansions reachable', () => {
    assert.deepEqual(expandPublicSeoPaths('/insights', SEO_I18N), [
      '/insights',
      '/en/insights',
    ]);
    for (const path of expandPublicSeoPaths('/insights', SEO_I18N)) {
      assertReachesPage(path, '/resolve/insights');
    }

    assertReachesPage('/articles', null);
    assertReachesPage('/en/articles', '/articles');
    assertReachesPage('/', null);
    assertReachesPage('/en', '/');
  });

  /** 本文 HTML 付与後の同一サイト href も page に届く */
  it('reaches the page for a localized body-html href', () => {
    const html = localizePublicHtmlHrefs('<a href="/about">About</a>', EN);
    assert.match(html, /href="\/en\/about"/);
    assertReachesPage('/en/about', '/resolve/about');
  });

  /** /en/admin は 404 のまま */
  it('still returns 404 for /en/admin', () => {
    const decision = resolveMiddlewareDecision('/en/admin', 'admin', ROUTING);
    assert.equal(decision.kind, 'notFound');
  });
});
