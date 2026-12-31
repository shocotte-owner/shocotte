import {
  ARTICLES_PARENT_SLUG,
  isArticlesParentPage,
} from '@/lib/articlesListPage';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('articlesListPage', () => {
  /** 親 slug 定数 */
  it('exposes articles parent slug', () => {
    assert.equal(ARTICLES_PARENT_SLUG, 'articles');
  });

  /** slug だけで親と判定する */
  it('detects parent by slug case-insensitively', () => {
    assert.equal(isArticlesParentPage({ slug: 'articles' }), true);
    assert.equal(isArticlesParentPage({ slug: 'Articles' }), true);
    assert.equal(isArticlesParentPage({ slug: 'news' }), false);
  });

  /** pageType があるときは articles のみ親 */
  it('requires articles pageType when provided', () => {
    assert.equal(
      isArticlesParentPage({ slug: 'articles', pageType: 'articles' }),
      true,
    );
    assert.equal(
      isArticlesParentPage({ slug: 'articles', pageType: 'normal' }),
      false,
    );
  });
});
