/**
 * 公開 href の locale 付与 — 付ける／付けないの否定形
 */
import { publicHref } from '@/lib/publicHref';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const EN = {
  locale: 'en',
  primaryLocale: 'ja',
  i18nEnabled: true,
  availableLocales: ['ja', 'en'],
} as const;

const JA = {
  locale: 'ja',
  primaryLocale: 'ja',
  i18nEnabled: true,
  availableLocales: ['ja', 'en'],
} as const;

describe('publicHref', () => {
  /** 主言語は無印のまま */
  it('keeps the bare path for the primary locale', () => {
    assert.equal(publicHref('/articles', JA), '/articles');
    assert.equal(publicHref('/', JA), '/');
    assert.equal(
      publicHref('/articles/x?from=%2Finsights', JA),
      '/articles/x?from=%2Finsights',
    );
  });

  /** 非主言語は path だけ付け、from は無印 */
  it('prefixes only the path and keeps the from query bare', () => {
    assert.equal(publicHref('/articles', EN), '/en/articles');
    assert.equal(publicHref('/', EN), '/en');
    assert.equal(
      publicHref('/articles/winter-reading-room?from=%2Finsights', EN),
      '/en/articles/winter-reading-room?from=%2Finsights',
    );
    assert.equal(publicHref('/insights', EN), '/en/insights');
    assert.equal(publicHref('/member/login', EN), '/en/member/login');
  });

  /** i18n OFF では付けない */
  it('does not prefix when i18n is disabled', () => {
    assert.equal(
      publicHref('/articles', { ...EN, i18nEnabled: false }),
      '/articles',
    );
  });

  /** メディア・API・管理は付けない */
  it('does not prefix storage, api, or admin paths', () => {
    assert.equal(publicHref('/storage/x.png', EN), '/storage/x.png');
    assert.equal(publicHref('/api/public/i18n', EN), '/api/public/i18n');
    assert.equal(
      publicHref('/sanctum/csrf-cookie', EN),
      '/sanctum/csrf-cookie',
    );
    assert.equal(publicHref('/admin', EN), '/admin');
    assert.equal(publicHref('/admin/dashboard', EN), '/admin/dashboard');
    assert.equal(publicHref('/_next/static/x.js', EN), '/_next/static/x.js');
  });

  /** 外部・メール・ハッシュのみは付けない */
  it('does not prefix external, mailto, or hash-only hrefs', () => {
    assert.equal(
      publicHref('https://example.com/x', EN),
      'https://example.com/x',
    );
    assert.equal(publicHref('//cdn.example.com/x', EN), '//cdn.example.com/x');
    assert.equal(
      publicHref('mailto:a@example.com', EN),
      'mailto:a@example.com',
    );
    assert.equal(publicHref('#cta', EN), '#cta');
    assert.equal(publicHref('', EN), '');
  });

  /** 既に付いていても二重にしない */
  it('does not double-prefix an already localized path', () => {
    assert.equal(publicHref('/en/about', EN), '/en/about');
    assert.equal(
      publicHref('/en/articles/x?from=%2Finsights', EN),
      '/en/articles/x?from=%2Finsights',
    );
  });

  /** hash は path 付与のあと残す */
  it('keeps the hash after prefixing the path', () => {
    assert.equal(publicHref('/about#team', EN), '/en/about#team');
  });
});
