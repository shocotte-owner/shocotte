import { buildAdminNav } from '@/modules/registry';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('buildAdminNav — rbac roles filter', () => {
  /** rbac 有効時、マトリクス nav は admin のみ */
  it('shows rbac matrix nav only for admin when the module is enabled', () => {
    const adminNav = buildAdminNav(['rbac'], ['users.manage'], 'admin');
    const editorNav = buildAdminNav(['rbac'], ['users.manage'], 'editor');

    assert.equal(
      adminNav.some((item) => item.href === '/admin/rbac'),
      true,
    );
    assert.equal(
      editorNav.some((item) => item.href === '/admin/rbac'),
      false,
    );
  });

  /** users.update だけではマトリクス nav は出ない（admin ロール必須） */
  it('hides matrix nav for non-admin even with users.update', () => {
    const editorNav = buildAdminNav(['rbac'], ['users.update'], 'editor');

    assert.equal(
      editorNav.some((item) => item.href === '/admin/rbac'),
      false,
    );
  });

  /** モジュール無効時は admin でも非表示 */
  it('hides rbac nav when the module is disabled even for admin', () => {
    const nav = buildAdminNav([], ['users.update'], 'admin');

    assert.equal(
      nav.some((item) => item.href === '/admin/rbac'),
      false,
    );
  });

  /** 互換列 role が admin でも、割当が admin でなければ非表示 */
  it('hides rbac nav when compat role is admin but assigned role is not', () => {
    const nav = buildAdminNav(['rbac'], ['users.manage'], 'admin', false);

    assert.equal(
      nav.some((item) => item.href === '/admin/rbac'),
      false,
    );
  });

  /** 互換列が editor でも、割当が admin なら表示する */
  it('shows rbac nav when assigned role is admin even if compat role is editor', () => {
    const nav = buildAdminNav(['rbac'], ['users.manage'], 'editor', true);

    assert.equal(
      nav.some((item) => item.href === '/admin/rbac'),
      true,
    );
  });
});
