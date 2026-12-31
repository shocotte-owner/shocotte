import { EMPTY_ARTICLE_PAGINATOR } from '@/lib/paginatedArticles';
import {
  mapTopDraftSectionsToPublic,
  topDraftArticlesLimit,
  topDraftNeedsArticles,
} from '@/lib/themePreview/mapTopDraftToPreview';
import type { ArticleSummary } from '@/lib/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** テスト用の記事サマリ */
function summary(id: number, slug: string): ArticleSummary {
  return {
    id,
    title: slug.toUpperCase(),
    slug,
    excerpt: null,
    visibility: 'public',
    publishedAt: null,
    categoryLabel: '',
    tagLabel: '',
  };
}

describe('themePreview/mapTopDraftToPreview', () => {
  /** 記事枠が無いとき needsArticles は false */
  it('returns false when no articles section', () => {
    assert.equal(
      topDraftNeedsArticles([{ id: 'h1', type: 'html', bodyHtml: '<p>x</p>' }]),
      false,
    );
  });

  /** 記事枠があれば true */
  it('returns true when an articles section exists', () => {
    assert.equal(
      topDraftNeedsArticles([
        { id: 'h1', type: 'html', bodyHtml: '' },
        { id: 'a1', type: 'articles', limit: 20 },
      ]),
      true,
    );
  });

  /** html は bodyHtml を残し、articles に一覧を載せる */
  it('maps html body and attaches articles to articles sections', () => {
    const articles = {
      ...EMPTY_ARTICLE_PAGINATOR,
      data: [summary(1, 'demo')],
      total: 1,
    };
    const mapped = mapTopDraftSectionsToPublic(
      [
        { id: 'h1', type: 'html', bodyHtml: '<p>Hello</p>' },
        { id: 'a1', type: 'articles', limit: 20 },
      ],
      articles,
    );

    assert.deepEqual(mapped, [
      { id: 'h1', type: 'html', bodyHtml: '<p>Hello</p>' },
      { id: 'a1', type: 'articles', articles },
    ]);
  });

  /** limit で data を切る */
  it('slices articles data by section limit', () => {
    const articles = {
      ...EMPTY_ARTICLE_PAGINATOR,
      data: [summary(1, 'a'), summary(2, 'b'), summary(3, 'c')],
      total: 3,
    };
    const mapped = mapTopDraftSectionsToPublic(
      [{ id: 'a1', type: 'articles', limit: 3 }],
      articles,
    );
    assert.equal(mapped[0]?.type, 'articles');
    if (mapped[0]?.type === 'articles') {
      assert.equal(mapped[0].articles.data.length, 3);
    }
    assert.equal(
      topDraftArticlesLimit([{ id: 'a1', type: 'articles', limit: 5 }]),
      5,
    );
  });

  /** 空の記事一覧でも articles キーは載せる */
  it('keeps empty articles payload on articles sections', () => {
    const mapped = mapTopDraftSectionsToPublic(
      [{ id: 'a1', type: 'articles', limit: 20 }],
      EMPTY_ARTICLE_PAGINATOR,
    );
    assert.deepEqual(mapped, [
      { id: 'a1', type: 'articles', articles: EMPTY_ARTICLE_PAGINATOR },
    ]);
  });
});
