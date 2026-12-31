import {
  adminSecurityResultPhase,
  adminSecurityStartPath,
} from '@/lib/adminSecurity';
import { buildAdminNav } from '@/modules/registry';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('本人用セキュリティの操作と導線', () => {
  /** 本人用の API と表示の契約を確認する */
  it('全体設定用の URL へ操作を送らない', () => {
    assert.equal(
      adminSecurityStartPath('enrollment'),
      '/admin/security/enrollment/start',
    );
    assert.equal(adminSecurityStartPath('email'), '/admin/security/email/send');
    assert.equal(
      adminSecurityStartPath('regenerate'),
      '/admin/security/recovery-codes/regenerate',
    );
  });
  /** 本人用の API と表示の契約を確認する */
  it('再認証と受信確認を別の段階として扱う', () => {
    assert.equal(
      adminSecurityResultPhase({ status: 'codeRequired' }, 'reauth'),
      'reauthCode',
    );
    assert.equal(
      adminSecurityResultPhase({ status: 'codeRequired' }, 'operation'),
      'email',
    );
    assert.equal(
      adminSecurityResultPhase({ status: 'enrollment' }, 'operation'),
      'enrollment',
    );
    assert.equal(
      adminSecurityResultPhase({ status: 'recoveryCodes' }, 'operation'),
      'recovery',
    );
  });
  /** 本人用の API と表示の契約を確認する */
  it('未知の応答を完了として表示しない', () => {
    const unexpected = JSON.parse('{"status":"unexpected"}');
    assert.equal(adminSecurityResultPhase(unexpected, 'operation'), null);
  });
  /** 本人用の API と表示の契約を確認する */
  it('設定管理とユーザー管理の権限がなくても本人用ナビを表示する', () => {
    const nav = buildAdminNav([], ['articles.manage'], 'editor');
    assert.ok(nav.some((item) => item.href === '/admin/security'));
    assert.ok(!nav.some((item) => item.href === '/admin/settings'));
    assert.ok(!nav.some((item) => item.href === '/admin/users'));
  });
});
