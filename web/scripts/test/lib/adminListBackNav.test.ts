/**
 * 管理一覧 from／page ヘルパ
 */
import {
  adminBackHrefFromFromParam,
  adminDetailHrefWithListBack,
  adminListHrefForBack,
  parseListPageParam,
  shouldSyncAdminListUrl,
} from '@/lib/adminListBackNav';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/adminListBackNav', () => {
  /** page クエリを整数にする */
  it('parses list page param', () => {
    assert.equal(parseListPageParam(null), 1);
    assert.equal(parseListPageParam('2'), 2);
    assert.equal(parseListPageParam('0'), 1);
    assert.equal(parseListPageParam('x'), 1);
  });

  /** 一覧 path とブラウザ path が一致するときだけ同期する */
  it('syncs only when canonical admin path matches list path', () => {
    assert.equal(
      shouldSyncAdminListUrl('/admin/articles', '/admin/articles'),
      true,
    );
    assert.equal(
      shouldSyncAdminListUrl('/secret/articles', '/admin/articles'),
      true,
    );
    assert.equal(
      shouldSyncAdminListUrl('/admin/articles/1', '/admin/articles'),
      false,
    );
    assert.equal(shouldSyncAdminListUrl(null, '/admin/articles'), false);
  });

  /** 編集 URL に from を付け、戻り先を復元する */
  it('builds detail href with from and resolves back href', () => {
    const listHref = adminListHrefForBack(
      '/admin/articles',
      { q: 'hello', status: 'draft' },
      2,
    );
    assert.equal(listHref, '/admin/articles?q=hello&status=draft&page=2');
    const detail = adminDetailHrefWithListBack('/admin/articles/9', listHref);
    assert.match(detail, /^\/admin\/articles\/9\?from=/);
    assert.equal(
      adminBackHrefFromFromParam('/admin/articles?page=2', '/admin/articles'),
      '/admin/articles?page=2',
    );
    assert.equal(
      adminBackHrefFromFromParam('evil', '/admin/articles'),
      '/admin/articles',
    );
  });
});
