/**
 * 記事詳細の一覧へ戻る — path / href ヘルパ
 */
import {
  ARTICLES_PARENT_PATH,
  ARTICLE_BACK_FROM_QUERY,
  articleBackPathToSlug,
  articleDetailHref,
  articleListPathFromSlug,
  normalizeArticleBackFromPath,
} from '@/lib/articleBackNav';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/articleBackNav', () => {
  /** 単一セグメント path と page 付きを許可し、ショップ等は拒否する */
  it('normalizes valid from paths and rejects others', () => {
    assert.equal(normalizeArticleBackFromPath('/articles'), '/articles');
    assert.equal(normalizeArticleBackFromPath('/insights'), '/insights');
    assert.equal(normalizeArticleBackFromPath(' /essay '), '/essay');
    assert.equal(
      normalizeArticleBackFromPath('/articles?page=2'),
      '/articles?page=2',
    );
    assert.equal(normalizeArticleBackFromPath(undefined), null);
    assert.equal(normalizeArticleBackFromPath(''), null);
    assert.equal(normalizeArticleBackFromPath('articles'), null);
    assert.equal(normalizeArticleBackFromPath('/articles/extra'), null);
    assert.equal(normalizeArticleBackFromPath('/../x'), null);
    assert.equal(normalizeArticleBackFromPath('//evil'), null);
    assert.equal(normalizeArticleBackFromPath('/forms/contact'), null);
    assert.equal(normalizeArticleBackFromPath('/shop'), null);
    assert.equal(normalizeArticleBackFromPath('/shop?page=2'), null);
  });

  /** 詳細 URL に from を付ける */
  it('builds article detail href with from query', () => {
    assert.equal(
      articleDetailHref('hello', ARTICLES_PARENT_PATH),
      `/articles/hello?${ARTICLE_BACK_FROM_QUERY}=%2Farticles`,
    );
    assert.equal(
      articleDetailHref('hello', '/insights'),
      `/articles/hello?${ARTICLE_BACK_FROM_QUERY}=%2Finsights`,
    );
    assert.equal(
      articleDetailHref('hello', '/articles?page=2'),
      `/articles/hello?${ARTICLE_BACK_FROM_QUERY}=%2Farticles%3Fpage%3D2`,
    );
    assert.equal(articleDetailHref('hello', 'bad'), '/articles/hello');
  });

  /** ハブ slug から list path */
  it('builds list path and slug from path', () => {
    assert.equal(articleListPathFromSlug('articles'), '/articles');
    assert.equal(articleListPathFromSlug('insights'), '/insights');
    assert.equal(articleBackPathToSlug('/insights'), 'insights');
    assert.equal(articleBackPathToSlug('/insights?page=2'), 'insights');
  });
});
