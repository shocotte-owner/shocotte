import { adminI18nUserMemoKey } from '@/lib/adminI18nHelpers';
import type { AuthUser } from '@/lib/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** 同一ユーザーの別オブジェクト */
function user(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    canAccessBackend: true,
    resolvedAdminLocale: 'ja',
    ...overrides,
  };
}

describe('adminI18nUserMemoKey', () => {
  /** 参照が違っても id と表示 locale が同じなら同じキー */
  it('is stable when only the user object identity changes', () => {
    assert.equal(adminI18nUserMemoKey(user()), adminI18nUserMemoKey(user()));
  });

  /** 表示 locale が変わったらキーも変わる */
  it('changes when resolvedAdminLocale changes', () => {
    assert.notEqual(
      adminI18nUserMemoKey(user({ resolvedAdminLocale: 'ja' })),
      adminI18nUserMemoKey(user({ resolvedAdminLocale: 'en' })),
    );
  });
});
