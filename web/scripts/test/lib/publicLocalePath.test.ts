import { localeSwitchPath, withLocalePrefix } from '@/lib/publicLocalePath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const AVAILABLE = ['ja', 'en'] as const;

describe('withLocalePrefix', () => {
  /** 主言語は無印のまま */
  it('keeps the bare path for the primary locale', () => {
    assert.equal(withLocalePrefix('/articles', 'ja', 'ja'), '/articles');
    assert.equal(withLocalePrefix('/', 'ja', 'ja'), '/');
  });

  /** 主言語以外は第1セグメントに locale を付ける */
  it('prefixes non-primary locales', () => {
    assert.equal(withLocalePrefix('/articles', 'en', 'ja'), '/en/articles');
    assert.equal(withLocalePrefix('/', 'en', 'ja'), '/en');
    assert.equal(
      withLocalePrefix('/articles/foo', 'en', 'ja'),
      '/en/articles/foo',
    );
  });

  /** 空の locale は付けない */
  it('does not prefix an empty locale', () => {
    assert.equal(withLocalePrefix('/articles', '', 'ja'), '/articles');
  });
});

describe('localeSwitchPath', () => {
  /** 無印から非主言語へ切替 */
  it('adds a locale prefix when switching away from primary', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/articles',
        targetLocale: 'en',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/en/articles',
    );
  });

  /** プレフィックス付きから主言語へ切替 */
  it('strips the prefix when switching to the primary locale', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/en/articles',
        targetLocale: 'ja',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/articles',
    );
    assert.equal(
      localeSwitchPath({
        pathname: '/en',
        targetLocale: 'ja',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/',
    );
  });

  /** from クエリは無印のまま、path だけ locale を付ける */
  it('keeps the from query bare and prefixes only the path', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/en/articles/winter-reading-room',
        search: '?from=/insights',
        targetLocale: 'ja',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/articles/winter-reading-room?from=/insights',
    );
    assert.equal(
      localeSwitchPath({
        pathname: '/articles/winter-reading-room',
        search: '?from=/insights',
        targetLocale: 'en',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/en/articles/winter-reading-room?from=/insights',
    );
  });

  /** プレフィックスを二重に付けない */
  it('does not double-prefix an already localized path', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/en/about',
        targetLocale: 'en',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/en/about',
    );
  });

  /** 利用できない locale では URL を変えない */
  it('does not invent a prefix for an unknown locale', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/articles',
        targetLocale: 'fr',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/articles',
    );
  });

  /** 空の search で ? を残さない */
  it('omits a trailing question mark when search is empty', () => {
    assert.equal(
      localeSwitchPath({
        pathname: '/articles',
        search: '?',
        targetLocale: 'en',
        primaryLocale: 'ja',
        availableLocales: AVAILABLE,
      }),
      '/en/articles',
    );
  });
});
