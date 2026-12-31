import {
  MIDDLEWARE_MATCHER,
  middlewareMatcherPattern,
  shouldRunMiddlewareForPath,
} from '@/lib/middlewareMatcher';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

describe('middlewareMatcher', () => {
  /** プロキシ第1セグメントそのものは middleware 対象外 */
  it('excludes exact proxy segments and their children', () => {
    for (const path of [
      '/api',
      '/api/public/settings',
      '/sanctum',
      '/sanctum/csrf-cookie',
      '/storage',
      '/storage/media/x.jpg',
      '/_next',
      '/_next/static/chunk.js',
      '/mcp',
      '/mcp/theme',
    ]) {
      assert.equal(
        shouldRunMiddlewareForPath(path),
        false,
        `${path} should be excluded`,
      );
    }
  });

  /**
   * 前方一致では除外しない（storage-admin / apiary が matcher から落ちる回帰）
   */
  it('includes paths that only share a prefix with excluded segments', () => {
    for (const path of [
      '/storage-admin',
      '/storage-admin/dashboard',
      '/storage-guide',
      '/apiary',
      '/mcp-tools',
      '/sanctum-notes',
    ]) {
      assert.equal(
        shouldRunMiddlewareForPath(path),
        true,
        `${path} should run middleware`,
      );
    }
  });

  /** 通常の公開・管理 path は対象 */
  it('includes ordinary site and admin paths', () => {
    assert.equal(shouldRunMiddlewareForPath('/'), true);
    assert.equal(shouldRunMiddlewareForPath('/articles'), true);
    assert.equal(shouldRunMiddlewareForPath('/admin/dashboard'), true);
    assert.equal(shouldRunMiddlewareForPath('/contact'), true);
  });

  /** config.matcher はセグメント境界の negative lookahead */
  it('uses segment-boundary lookaheads', () => {
    const pattern = middlewareMatcherPattern();
    assert.equal(pattern, MIDDLEWARE_MATCHER);
    assert.match(pattern, /storage\(\?:\/\|\$\)/);
    assert.match(pattern, /api\(\?:\/\|\$\)/);
    assert.doesNotMatch(pattern, /\(\?!api\|sanctum\|storage/);
  });

  /** proxy.ts の静的 matcher が MIDDLEWARE_MATCHER とずれたら fail */
  it('keeps proxy.ts static matcher in sync', () => {
    const middlewarePath = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../../src/proxy.ts',
    );
    const source = readFileSync(middlewarePath, 'utf8');
    assert.equal(
      source.includes(`'${MIDDLEWARE_MATCHER}'`),
      true,
      'proxy.ts matcher must equal MIDDLEWARE_MATCHER',
    );
  });
});
