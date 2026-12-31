import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isMemberGuestAuthHref,
  rewriteMemberGuestAuthLinksInHtml,
} from '@/lib/html/rewriteMemberGuestAuthLinks';

describe('rewriteMemberGuestAuthLinksInHtml', () => {
  /** ログインリンクはマイページへ差し替わる */
  it('rewrites login anchor href and label', () => {
    const out = rewriteMemberGuestAuthLinksInHtml(
      '<p><a href="/member/login" class="cta">ログイン</a></p>',
      'マイページ',
    );
    assert.match(out, /href="\/member\/account"/);
    assert.match(out, />マイページ</);
    assert.doesNotMatch(out, /\/member\/login/);
    assert.doesNotMatch(out, />ログイン</);
  });

  /** 会員登録も同様 */
  it('rewrites register anchor', () => {
    const out = rewriteMemberGuestAuthLinksInHtml(
      '<a href="/member/register">会員になる</a>',
      'My account',
    );
    assert.match(out, /href="\/member\/account"/);
    assert.match(out, />My account</);
  });

  /** クエリ付きログインも対象 */
  it('rewrites login with query string', () => {
    const out = rewriteMemberGuestAuthLinksInHtml(
      '<a href="/member/login?redirect=/member/account">Sign in</a>',
      'My account',
    );
    assert.match(out, /href="\/member\/account"/);
  });

  /** 無関係なリンクは触らない */
  it('leaves unrelated anchors unchanged', () => {
    const html =
      '<a href="/articles">記事</a> <a href="/member/account">既にマイページ</a>';
    const out = rewriteMemberGuestAuthLinksInHtml(html, 'マイページ');
    assert.equal(out, html);
  });

  /** ログイン・登録パス判定 */
  it('detects guest auth hrefs', () => {
    assert.equal(isMemberGuestAuthHref('/member/login'), true);
    assert.equal(isMemberGuestAuthHref('/member/register/'), true);
    assert.equal(isMemberGuestAuthHref('/member/account'), false);
    assert.equal(isMemberGuestAuthHref('/about'), false);
  });
});
