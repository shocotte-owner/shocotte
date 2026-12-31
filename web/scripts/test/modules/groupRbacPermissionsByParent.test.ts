import { groupRbacPermissionsByParent } from '@/modules/rbac/groupRbacPermissionsByParent';
import type { RbacPermission } from '@/modules/rbac/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * テスト用の権限行を作る
 *
 * @param partial 上書き
 */
function perm(
  partial: Pick<RbacPermission, 'id' | 'slug' | 'parentSlug'> &
    Partial<RbacPermission>,
): RbacPermission {
  return {
    name: partial.slug,
    description: '',
    ...partial,
  };
}

describe('groupRbacPermissionsByParent', () => {
  /** サブは親の下に付き、親無しは一段のまま */
  it('nests children under matching parents and keeps bare parents flat', () => {
    const articles = perm({
      id: 1,
      slug: 'articles.manage',
      parentSlug: null,
    });
    const usersManage = perm({
      id: 2,
      slug: 'users.manage',
      parentSlug: null,
    });
    const usersCreate = perm({
      id: 3,
      slug: 'users.create',
      parentSlug: 'users.manage',
    });
    const usersDelete = perm({
      id: 4,
      slug: 'users.delete',
      parentSlug: 'users.manage',
    });

    const result = groupRbacPermissionsByParent([
      articles,
      usersManage,
      usersCreate,
      usersDelete,
    ]);

    assert.equal(result.groups.length, 2);
    assert.equal(result.groups[0]?.parent.id, 1);
    assert.deepEqual(result.groups[0]?.children, []);
    assert.equal(result.groups[1]?.parent.id, 2);
    assert.deepEqual(
      result.groups[1]?.children.map((c) => c.id),
      [3, 4],
    );
    assert.deepEqual(result.orphans, []);
  });

  /** 親が一覧に無いサブは orphans（フラットへ落とさないための否定） */
  it('puts children without a listed parent into orphans', () => {
    const orphan = perm({
      id: 9,
      slug: 'users.create',
      parentSlug: 'users.manage',
    });

    const result = groupRbacPermissionsByParent([orphan]);

    assert.deepEqual(result.groups, []);
    assert.deepEqual(
      result.orphans.map((o) => o.id),
      [9],
    );
  });

  /** サブを親と同列のトップに出さない */
  it('does not list nested children as top-level groups', () => {
    const parent = perm({
      id: 1,
      slug: 'users.manage',
      parentSlug: null,
    });
    const child = perm({
      id: 2,
      slug: 'users.create',
      parentSlug: 'users.manage',
    });

    const result = groupRbacPermissionsByParent([child, parent]);

    assert.equal(result.groups.length, 1);
    assert.equal(result.groups[0]?.parent.id, 1);
    assert.equal(result.groups[0]?.children[0]?.id, 2);
    assert.equal(result.orphans.length, 0);
  });
});
