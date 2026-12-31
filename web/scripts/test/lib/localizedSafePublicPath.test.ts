/**
 * ログイン後などの戻り先 — locale 付与と拒否
 */
import { localizedSafePublicPath } from '@/lib/localizedSafePublicPath';
import type { PublicHrefLocale } from '@/lib/publicHref';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const EN: PublicHrefLocale = {
  locale: 'en',
  primaryLocale: 'ja',
  i18nEnabled: true,
  availableLocales: ['ja', 'en'],
};

const JA: PublicHrefLocale = {
  ...EN,
  locale: 'ja',
};

describe('localizedSafePublicPath', () => {
  /** 未指定の戻り先は訪問者 locale のトップ */
  it('prefixes the fallback top for a missing redirect', () => {
    assert.equal(localizedSafePublicPath(null, EN), '/en');
    assert.equal(localizedSafePublicPath(null, JA), '/');
  });

  /** 無印の会員 path に locale を付ける */
  it('prefixes a bare member path', () => {
    assert.equal(
      localizedSafePublicPath('/member/account', EN),
      '/en/member/account',
    );
    assert.equal(
      localizedSafePublicPath('/member/login?redirect=/member/account', EN),
      '/en/member/login?redirect=/member/account',
    );
  });

  /** 既に付いている path は二重にしない */
  it('does not double-prefix an already localized path', () => {
    assert.equal(localizedSafePublicPath('/en/about', EN), '/en/about');
  });

  /** 外部 URL はトップへ落とし、そのトップに locale を付ける */
  it('falls back to the localized top for an external url', () => {
    assert.equal(
      localizedSafePublicPath('https://attacker.example/x', EN),
      '/en',
    );
  });

  /** i18n OFF では付けない */
  it('does not prefix when i18n is disabled', () => {
    assert.equal(
      localizedSafePublicPath('/member/account', { ...EN, i18nEnabled: false }),
      '/member/account',
    );
  });
});
