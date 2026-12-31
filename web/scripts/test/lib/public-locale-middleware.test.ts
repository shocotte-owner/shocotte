import {
  resolveLocaleMiddlewareRewriteTo,
  resolveMiddlewareDecision,
} from '@/lib/middlewareLogic';
import { stripPublicLocalePrefix } from '@/lib/publicLocalePath';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const I18N_ON: PublicLocaleRoutingConfig = {
  i18nEnabled: true,
  primaryLocale: 'ja',
  availableLocales: ['ja', 'en'],
};

const I18N_OFF: PublicLocaleRoutingConfig = {
  i18nEnabled: false,
  primaryLocale: 'ja',
  availableLocales: ['ja'],
};

describe('public locale file-route rewrite', () => {
  /** /en/articles はファイルルートへ rewrite する（null 禁止） */
  it('rewrites /en/articles to /articles', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/articles', 'admin', I18N_ON),
      '/articles',
    );
  });

  /** 記事詳細のファイルルートも rewrite する */
  it('rewrites /en/articles/foo to /articles/foo', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/articles/foo', 'admin', I18N_ON),
      '/articles/foo',
    );
  });

  /** /en は TOP のファイルルートへ rewrite する */
  it('rewrites /en to /', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en', 'admin', I18N_ON),
      '/',
    );
  });

  /** 会員・フォームのファイルルートも rewrite する */
  it('rewrites locale-prefixed member and form file routes', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/member/login', 'admin', I18N_ON),
      '/member/login',
    );
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/forms/contact', 'admin', I18N_ON),
      '/forms/contact',
    );
  });

  /** 無印 /articles は余計な rewrite をしない */
  it('does not rewrite unprefixed /articles', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/articles', 'admin', I18N_ON),
      null,
    );
  });
});

describe('public locale resolve / redirect / 404', () => {
  /** CMS 単一セグメントは /resolve へ */
  it('rewrites /en/about to /resolve/about', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/about', 'admin', I18N_ON),
      '/resolve/about',
    );
  });

  /** /en/admin は管理へ rewrite せず 404 */
  it('returns 404 for /en/admin and does not rewrite to admin', () => {
    const decision = resolveMiddlewareDecision('/en/admin', 'admin', I18N_ON);
    assert.equal(decision.kind, 'notFound');
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/admin', 'admin', I18N_ON),
      null,
    );
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/admin/settings', 'admin', I18N_ON),
      null,
    );
  });

  /** カスタム管理パス付き locale も 404 */
  it('returns 404 for locale prefix plus configured admin path', () => {
    const decision = resolveMiddlewareDecision('/en/secret', 'secret', I18N_ON);
    assert.equal(decision.kind, 'notFound');
  });

  /** 主言語付き URL は無印へ 301 */
  it('redirects primary-locale prefix to the bare path', () => {
    const decision = resolveMiddlewareDecision('/ja/about', 'admin', I18N_ON);
    assert.equal(decision.kind, 'redirect');
    if (decision.kind === 'redirect') {
      assert.equal(decision.location, '/about');
    }
  });

  /** 管理パスが admin 以外のとき、無印 /admin は 404 */
  it('returns 404 for unprefixed /admin when the configured path is custom', () => {
    const decision = resolveMiddlewareDecision('/admin', 'secret', I18N_ON);
    assert.equal(decision.kind, 'notFound');
  });
});

describe('public locale prefix boundaries', () => {
  /** 公開多言語 OFF では /en/articles を locale と見なさず、複数セグメント欠けへ寄せる */
  it('does not strip locale when public i18n is off', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/articles', 'admin', I18N_OFF),
      '/resolve/cms-not-found',
    );
  });

  /** 利用可能でない locale はプレフィックスではなく複数セグメント欠けへ寄せる */
  it('does not treat unknown locale codes as a prefix', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/fr/articles', 'admin', I18N_ON),
      '/resolve/cms-not-found',
    );
  });

  /** locale 付きの未知複数セグメントも欠け resolve へ */
  it('rewrites locale-prefixed multi-segment unknowns to missing resolve', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/foo/bar', 'admin', I18N_ON),
      '/resolve/cms-not-found',
    );
  });

  /** locale 付きの未知 member path も欠け resolve へ */
  it('rewrites locale-prefixed unknown member paths to missing resolve', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/member/213', 'admin', I18N_ON),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/member/login', 'admin', I18N_ON),
      '/member/login',
    );
  });

  /** infra パスは locale 付きでも Core プロキシへ rewrite しない */
  it('does not rewrite locale-prefixed api paths', () => {
    assert.equal(
      resolveLocaleMiddlewareRewriteTo('/en/api/public/i18n', 'admin', I18N_ON),
      null,
    );
  });

  /** 無印公開は主言語、/{locale}/ はパスの locale */
  it('sets visitor locale from the path', () => {
    const prefixed = resolveMiddlewareDecision(
      '/en/articles',
      'admin',
      I18N_ON,
    );
    const bare = resolveMiddlewareDecision('/articles', 'admin', I18N_ON);
    assert.equal(prefixed.kind, 'rewrite');
    assert.equal(bare.kind, 'next');
    if (prefixed.kind === 'rewrite') {
      assert.equal(prefixed.visitorLocale, 'en');
    }
    if (bare.kind === 'next') {
      assert.equal(bare.visitorLocale, 'ja');
    }
  });
});

describe('stripPublicLocalePrefix', () => {
  /** 利用可能 locale だけを除く */
  it('strips known locale prefixes only', () => {
    assert.deepEqual(stripPublicLocalePrefix('/en/articles', ['ja', 'en']), {
      locale: 'en',
      pathname: '/articles',
    });
    assert.deepEqual(stripPublicLocalePrefix('/EN/about', ['en']), {
      locale: 'en',
      pathname: '/about',
    });
    assert.deepEqual(stripPublicLocalePrefix('/about', ['ja', 'en']), {
      locale: null,
      pathname: '/about',
    });
  });
});
