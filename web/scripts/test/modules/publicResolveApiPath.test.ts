import {
  parsePublicListPage,
  publicResolveApiPath,
} from '@/themes/_shared/loaders/resolveSlug';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('publicResolveApiPath', () => {
  /** page 未指定ではクエリを付けない（1 ページ目の既定） */
  it('omits query when page is omitted', () => {
    assert.equal(publicResolveApiPath('articles'), '/public/resolve/articles');
  });

  /** page=2 を Core の Laravel paginator 契約どおり付ける */
  it('appends page query for page 2 and above', () => {
    assert.equal(
      publicResolveApiPath('articles', { page: 2 }),
      '/public/resolve/articles?page=2',
    );
    assert.equal(
      publicResolveApiPath('news', { page: 1 }),
      '/public/resolve/news?page=1',
    );
  });

  /** 不正 page はクエリに載せない（page=1 相当の未転送に落とす） */
  it('ignores non-positive or non-integer page', () => {
    assert.equal(
      publicResolveApiPath('articles', { page: 0 }),
      '/public/resolve/articles',
    );
    assert.equal(
      publicResolveApiPath('articles', { page: -1 }),
      '/public/resolve/articles',
    );
    assert.equal(
      publicResolveApiPath('articles', { page: 1.5 }),
      '/public/resolve/articles',
    );
  });

  /** slug は encode する */
  it('encodes slug', () => {
    assert.equal(
      publicResolveApiPath('a b', { page: 2 }),
      '/public/resolve/a%20b?page=2',
    );
  });
});

describe('parsePublicListPage', () => {
  /** 正常な page 文字列 */
  it('parses positive integer strings', () => {
    assert.equal(parsePublicListPage('2'), 2);
    assert.equal(parsePublicListPage(['3']), 3);
  });

  /** 不正値は undefined（転送しない） */
  it('returns undefined for missing or invalid values', () => {
    assert.equal(parsePublicListPage(undefined), undefined);
    assert.equal(parsePublicListPage(''), undefined);
    assert.equal(parsePublicListPage('0'), undefined);
    assert.equal(parsePublicListPage('-1'), undefined);
    assert.equal(parsePublicListPage('abc'), undefined);
  });
});
