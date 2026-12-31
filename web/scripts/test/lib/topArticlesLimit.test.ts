import {
  normalizeTopArticlesLimit,
  resolveTopArticlesDisplayLimit,
  TOP_ARTICLES_LIMIT_DEFAULT,
} from '@/lib/topArticlesLimit';
import {
  createArticlesSectionDraft,
  parseTopSectionsForEdit,
  serializeTopSections,
} from '@/lib/topSections';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('topArticlesLimit', () => {
  /** 範囲外は既定へ */
  it('normalizeTopArticlesLimit falls back to default', () => {
    assert.equal(normalizeTopArticlesLimit(5), 5);
    assert.equal(normalizeTopArticlesLimit(7), 7);
    assert.equal(normalizeTopArticlesLimit(0), TOP_ARTICLES_LIMIT_DEFAULT);
    assert.equal(normalizeTopArticlesLimit(101), TOP_ARTICLES_LIMIT_DEFAULT);
    assert.equal(
      normalizeTopArticlesLimit(undefined),
      TOP_ARTICLES_LIMIT_DEFAULT,
    );
  });

  /** 複数 articles は最大件数 */
  it('resolveTopArticlesDisplayLimit uses max', () => {
    assert.equal(resolveTopArticlesDisplayLimit([3, 10, 5]), 10);
    assert.equal(
      resolveTopArticlesDisplayLimit([]),
      TOP_ARTICLES_LIMIT_DEFAULT,
    );
  });
});

describe('topSections articles limit', () => {
  /** 省略時は既定を下書きへ載せる */
  it('parseTopSectionsForEdit defaults missing limit', () => {
    const sections = parseTopSectionsForEdit(
      JSON.stringify([{ id: 'a1', type: 'articles' }]),
    );
    assert.equal(sections[0]?.type, 'articles');
    if (sections[0]?.type === 'articles') {
      assert.equal(sections[0].limit, TOP_ARTICLES_LIMIT_DEFAULT);
    }
  });

  /** serialize は limit を残す */
  it('serializeTopSections writes limit', () => {
    const draft = createArticlesSectionDraft();
    draft.limit = 5;
    const parsed = JSON.parse(serializeTopSections([draft])) as Array<{
      limit?: number;
    }>;
    assert.equal(parsed[0]?.limit, 5);
  });
});
