import {
  canDeleteRbacRole,
  canEditRbacName,
  canEditRbacPermissions,
  isRbacCustomerRole,
  isRbacUiRole,
} from '@/modules/rbac/rbacRoleUi';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('rbacRoleUi', () => {
  /** customer は一覧から除外する */
  it('hides customer from the RBAC UI list', () => {
    assert.equal(isRbacCustomerRole({ slug: 'customer' }), true);
    assert.equal(isRbacUiRole({ slug: 'customer' }), false);
    assert.equal(isRbacUiRole({ slug: 'admin' }), true);
    assert.equal(isRbacUiRole({ slug: 'editor' }), true);
    assert.equal(isRbacUiRole({ slug: 'content-ops' }), true);
  });

  /** admin の権限は読取専用、表示名は編集可 */
  it('makes admin permissions read-only and keeps name editable', () => {
    assert.equal(canEditRbacPermissions({ slug: 'admin' }), false);
    assert.equal(canEditRbacName({ slug: 'admin' }), true);
  });

  /** editor / カスタムは権限トグル可 */
  it('allows editor and custom permission toggles', () => {
    assert.equal(canEditRbacPermissions({ slug: 'editor' }), true);
    assert.equal(canEditRbacPermissions({ slug: 'content-ops' }), true);
    assert.equal(canEditRbacName({ slug: 'editor' }), true);
  });

  /** customer は name / 権限とも編集不可 */
  it('rejects customer for name and permission edits', () => {
    assert.equal(canEditRbacPermissions({ slug: 'customer' }), false);
    assert.equal(canEditRbacName({ slug: 'customer' }), false);
  });

  /** 削除 UI はカスタムのみ（builtin は不可） */
  it('allows delete UI only for custom roles', () => {
    assert.equal(
      canDeleteRbacRole({ slug: 'content-ops', isBuiltin: false }),
      true,
    );
    assert.equal(canDeleteRbacRole({ slug: 'admin', isBuiltin: true }), false);
    assert.equal(canDeleteRbacRole({ slug: 'editor', isBuiltin: true }), false);
    assert.equal(
      canDeleteRbacRole({ slug: 'customer', isBuiltin: true }),
      false,
    );
  });
});
