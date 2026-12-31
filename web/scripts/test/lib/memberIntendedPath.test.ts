import {
  memberGuestAuthHref,
  optionalSafeSameSitePath,
} from '@/lib/memberIntendedPath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('memberIntendedPath', () => {
  /** 同一サイトは残し、会員ゲスト画面と外部は捨てる */
  it('keeps same-site return paths and drops guest auth screens', () => {
    assert.equal(optionalSafeSameSitePath('/shop/checkout'), '/shop/checkout');
    assert.equal(optionalSafeSameSitePath('/'), '/');
    assert.equal(optionalSafeSameSitePath('/member/login'), null);
    assert.equal(optionalSafeSameSitePath('https://evil.example/'), null);
    assert.equal(optionalSafeSameSitePath(null), null);
  });

  /** 戻り先があるときだけ redirect を付ける */
  it('puts redirect on guest auth hrefs', () => {
    assert.equal(memberGuestAuthHref('/member/login', null), '/member/login');
    assert.equal(
      memberGuestAuthHref('/member/register', '/shop/checkout'),
      '/member/register?redirect=%2Fshop%2Fcheckout',
    );
  });
});
