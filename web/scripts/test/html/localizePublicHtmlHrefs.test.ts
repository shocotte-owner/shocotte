/**
 * 公開本文 HTML の href 付与 — 付ける／付けないの否定形
 */
import { localizePublicHtmlHrefs } from '@/lib/html/localizePublicHtmlHrefs';
import { rewriteMemberGuestAuthLinksInHtml } from '@/lib/html/rewriteMemberGuestAuthLinks';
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

describe('localizePublicHtmlHrefs', () => {
  /** 非主言語は同一サイト path だけ付ける */
  it('prefixes same-site anchors for a non-primary visitor', () => {
    const out = localizePublicHtmlHrefs(
      '<p>See <a href="/about" class="cta">About</a></p>',
      EN,
    );

    assert.equal(out, '<p>See <a href="/en/about" class="cta">About</a></p>');
  });

  /** 主言語は無印のまま */
  it('keeps bare hrefs for the primary locale', () => {
    const html = '<a href="/about">About</a>';

    assert.equal(localizePublicHtmlHrefs(html, JA), html);
  });

  /** i18n OFF では付けない */
  it('does not prefix when i18n is disabled', () => {
    const html = '<a href="/about">About</a>';

    assert.equal(
      localizePublicHtmlHrefs(html, { ...EN, i18nEnabled: false }),
      html,
    );
  });

  /** /storage・外部・mailto・ハッシュのみは付けない */
  it('does not prefix storage, external, mailto, or hash-only hrefs', () => {
    const html = [
      '<a href="/storage/media/x.png">img</a>',
      '<a href="https://example.com/about">ext</a>',
      '<a href="//cdn.example.com/x">proto</a>',
      '<a href="mailto:a@example.com">mail</a>',
      '<a href="#cta">jump</a>',
    ].join(' ');

    assert.equal(localizePublicHtmlHrefs(html, EN), html);
  });

  /** 管理パスは付けない */
  it('does not prefix admin paths', () => {
    const html = '<a href="/admin/pages">admin</a>';

    assert.equal(localizePublicHtmlHrefs(html, EN), html);
  });

  /** 既に付いている path は二重にしない */
  it('does not double-prefix an already localized href', () => {
    const html = '<a href="/en/about">About</a>';

    assert.equal(localizePublicHtmlHrefs(html, EN), html);
  });

  /** from クエリは無印のまま、path だけ付ける */
  it('prefixes the path and keeps the from query bare', () => {
    const out = localizePublicHtmlHrefs(
      '<a href="/articles/foo?from=/insights">post</a>',
      EN,
    );

    assert.equal(out, '<a href="/en/articles/foo?from=/insights">post</a>');
  });

  /** hash は path 付与のあと残す */
  it('keeps the hash after prefixing the path', () => {
    const out = localizePublicHtmlHrefs('<a href="/about#team">Team</a>', EN);

    assert.equal(out, '<a href="/en/about#team">Team</a>');
  });

  /** 単一引用の href も付ける */
  it('prefixes single-quoted hrefs', () => {
    const out = localizePublicHtmlHrefs("<a href='/articles'>List</a>", EN);

    assert.equal(out, "<a href='/en/articles'>List</a>");
  });

  /** 会員差し替え後のマイページ href にも付ける（先に prefix すると差し替えが外れる） */
  it('prefixes account href after the guest-auth rewrite', () => {
    const rewritten = rewriteMemberGuestAuthLinksInHtml(
      '<a href="/member/login">ログイン</a>',
      'マイページ',
    );
    const out = localizePublicHtmlHrefs(rewritten, EN);

    assert.match(out, /href="\/en\/member\/account"/);
    assert.doesNotMatch(out, /\/member\/login/);
  });
});
