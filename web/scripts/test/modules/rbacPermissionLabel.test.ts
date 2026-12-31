import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  permissionDescription,
  permissionLabel,
} from '@/modules/rbac/rbacPermissionLabel';
import type { RbacPermission } from '@/modules/rbac/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** テスト用の権限行 */
function permission(overrides: Partial<RbacPermission> = {}): RbacPermission {
  return {
    id: 1,
    slug: 'articles.manage',
    name: 'DBの日本語名',
    description: 'DBの日本語説明',
    parentSlug: null,
    ...overrides,
  };
}

/** 実環境と同じく、未登録キーはキー自身を返す翻訳関数 */
function translator(translations: Record<string, string>): AdminTranslateFn {
  return (key) => translations[key] ?? key;
}

describe('RBAC permission labels', () => {
  /** Core 権限は RBAC 辞書から表示文言を解決する */
  it('resolves Core abilities from the RBAC dictionary', () => {
    const t = translator({
      'ui.rbac.abilities.articles_manage.label': 'Posts',
      'ui.rbac.abilities.articles_manage.description':
        'Create, edit, and publish articles.',
    });
    const target = permission();

    assert.equal(permissionLabel(t, target), 'Posts');
    assert.equal(
      permissionDescription(t, target),
      'Create, edit, and publish articles.',
    );
  });

  /** モジュール権限はモジュール自身の管理辞書から表示文言を解決する */
  it('resolves EC abilities from the EC module dictionary', () => {
    const t = translator({
      'ui.ec.abilities.ec_catalog_manage.label': 'Catalog',
      'ui.ec.abilities.ec_catalog_manage.description':
        'Create, edit, publish products and manage stock.',
    });
    const target = permission({ slug: 'ec.catalog.manage' });

    assert.equal(permissionLabel(t, target), 'Catalog');
    assert.equal(
      permissionDescription(t, target),
      'Create, edit, publish products and manage stock.',
    );
  });

  /** 辞書にない独自権限は API の権限名・説明を表示する */
  it('falls back to the permission row when no dictionary entry exists', () => {
    const target = permission({ slug: 'custom.unknown' });

    assert.equal(permissionLabel(translator({}), target), 'DBの日本語名');
    assert.equal(
      permissionDescription(translator({}), target),
      'DBの日本語説明',
    );
  });
});
