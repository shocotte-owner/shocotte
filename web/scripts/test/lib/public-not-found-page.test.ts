import { publicPageDataFromNotFoundPage } from '@/lib/publicNotFoundPage';
import { PUBLIC_NOT_FOUND_PAGE_SLUG } from '@/lib/publicNotFoundPageSlug';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('publicPageDataFromNotFoundPage', () => {
  /** title / body 以外は固定ページ chrome・SEO を空けて staticPage に渡す */
  it('maps wire to PublicPageData with empty chrome fields', () => {
    const page = publicPageDataFromNotFoundPage({
      title: 'Missing',
      body: '<p>gone</p>',
    });

    assert.equal(page.title, 'Missing');
    assert.equal(page.body, '<p>gone</p>');
    assert.equal(page.slug, PUBLIC_NOT_FOUND_PAGE_SLUG);
    assert.equal(page.visibility, 'public');
    assert.equal(page.eyebrow, null);
    assert.equal(page.lead, null);
    assert.equal(page.heroMediaUrl, null);
    assert.equal(page.ctaLabel, null);
    assert.equal(page.ctaHref, null);
    assert.equal(page.publishedAt, null);
    assert.equal(page.metaTitle, null);
    assert.equal(page.metaDescription, null);
  });

  /** body 未設定も受け付ける */
  it('allows null body', () => {
    const page = publicPageDataFromNotFoundPage({
      title: 'Only title',
      body: null,
    });

    assert.equal(page.body, null);
  });
});
