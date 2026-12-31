import { resolveAdminLoginRedirectForUnauthorized } from '@/lib/adminPath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * 管理 401 リダイレクトが公開 path を admin base に誤用しないこと
 */
describe('resolveAdminLoginRedirectForUnauthorized', () => {
  /**
   * /shop を管理 base とみなさない（KB-029）
   */
  it('does not treat /shop as admin base (KB-029 /shop/login)', () => {
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/shop/order-complete', null),
      null,
    );
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/member/login', null),
      null,
    );
  });

  /**
   * 実管理 base 配下のみログインへ飛ばす
   */
  it('redirects only under the real admin base', () => {
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/admin/dashboard', null),
      '/admin/login',
    );
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/admin/login', null),
      null,
    );
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/backend/users', 'backend'),
      '/backend/login',
    );
  });

  /**
   * 会員 path はリダイレクトしない
   */
  it('does not redirect member paths', () => {
    assert.equal(
      resolveAdminLoginRedirectForUnauthorized('/member/account', null),
      null,
    );
  });
});
