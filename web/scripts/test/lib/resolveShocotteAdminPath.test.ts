import { adminHref } from '@/lib/adminPath';
import {
  configuredAdminPathForTest,
  resolveMiddlewareRewrite,
} from '@/lib/middlewareLogic';
import { resolveShocotteAdminPath } from '@/lib/resolveShocotteAdminPath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('resolveShocotteAdminPath', () => {
  /** 空・空白は admin */
  it('falls back to admin for empty input', () => {
    assert.equal(resolveShocotteAdminPath(''), 'admin');
    assert.equal(resolveShocotteAdminPath('   '), 'admin');
    assert.equal(resolveShocotteAdminPath(null), 'admin');
    assert.equal(resolveShocotteAdminPath(undefined), 'admin');
  });

  /** Core と同じ予約語は admin */
  it('falls back to admin for reserved segments', () => {
    assert.equal(resolveShocotteAdminPath('api'), 'admin');
    assert.equal(resolveShocotteAdminPath('articles'), 'admin');
    assert.equal(resolveShocotteAdminPath('forms'), 'admin');
    assert.equal(resolveShocotteAdminPath('member'), 'admin');
    assert.equal(resolveShocotteAdminPath('storage'), 'admin');
    assert.equal(resolveShocotteAdminPath('sanctum'), 'admin');
    assert.equal(resolveShocotteAdminPath('mcp'), 'admin');
    assert.equal(resolveShocotteAdminPath('resolve'), 'admin');
    assert.equal(resolveShocotteAdminPath('_next'), 'admin');
  });

  /** 不正スラッグと 65 文字超は admin */
  it('falls back to admin for invalid slugs', () => {
    assert.equal(resolveShocotteAdminPath('admin/foo'), 'admin');
    assert.equal(resolveShocotteAdminPath('my_cms'), 'admin');
    assert.equal(resolveShocotteAdminPath('a'.repeat(65)), 'admin');
  });

  /** 有効値は小文字化して通す */
  it('accepts a valid custom path and lowercases it', () => {
    assert.equal(resolveShocotteAdminPath('My-CMS'), 'my-cms');
    assert.equal(resolveShocotteAdminPath('secret-panel'), 'secret-panel');
    assert.equal(resolveShocotteAdminPath('admin'), 'admin');
  });

  /** リンク生成も予約語を admin に落とす */
  it('builds adminHref with the same fallback as Core', () => {
    assert.equal(adminHref('/admin/dashboard', 'api'), '/admin/dashboard');
    assert.equal(
      adminHref('/admin/dashboard', 'secret-panel'),
      '/secret-panel/dashboard',
    );
  });
});

describe('configuredAdminPathForTest', () => {
  /**
   * env を一時的に差し替えて戻す
   *
   * @param value セットする値。undefined で未設定
   * @param run 本体
   */
  function withAdminPathEnv(value: string | undefined, run: () => void): void {
    const previous = process.env.SHOCOTTE_ADMIN_PATH;
    if (value === undefined) {
      delete process.env.SHOCOTTE_ADMIN_PATH;
    } else {
      process.env.SHOCOTTE_ADMIN_PATH = value;
    }
    try {
      run();
    } finally {
      if (previous === undefined) {
        delete process.env.SHOCOTTE_ADMIN_PATH;
      } else {
        process.env.SHOCOTTE_ADMIN_PATH = previous;
      }
    }
  }

  /** 未設定は admin */
  it('uses admin when env is missing', () => {
    withAdminPathEnv(undefined, () => {
      assert.equal(configuredAdminPathForTest(), 'admin');
    });
  });

  /** 予約語 env は middleware も admin として rewrite する */
  it('treats reserved env as admin for middleware rewrite', () => {
    withAdminPathEnv('api', () => {
      const base = configuredAdminPathForTest();
      assert.equal(base, 'admin');
      assert.equal(
        resolveMiddlewareRewrite('/admin/dashboard', base),
        '/admin/dashboard',
      );
      assert.equal(resolveMiddlewareRewrite('/api/dashboard', base), null);
    });
  });
});
