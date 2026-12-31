import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { memberAccountAdmissionRedirect } from '@/lib/memberAccountAdmission';

describe('memberAccountAdmissionRedirect', () => {
  /** ゲストはログインへ（戻り先付き） */
  it('sends guests to member login with redirect back to account', () => {
    assert.equal(
      memberAccountAdmissionRedirect(null),
      '/member/login?redirect=/member/account',
    );
  });

  /** バックエンド利用者は公開トップへ */
  it('sends backend users to the public top', () => {
    assert.equal(
      memberAccountAdmissionRedirect({ canAccessBackend: true }),
      '/',
    );
  });

  /** 会員は准入（リダイレクトなし） */
  it('allows member users through without redirect', () => {
    assert.equal(
      memberAccountAdmissionRedirect({ canAccessBackend: false }),
      null,
    );
  });
});
