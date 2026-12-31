import { PUBLIC_NOT_FOUND_PAGE_SLUG } from '@/lib/publicNotFoundPageSlug';
import { mapNotFoundDraftToPageForm } from '@/lib/themePreview/mapNotFoundDraftToPageForm';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('mapNotFoundDraftToPageForm', () => {
  /** 404 編集値を staticPage プレビュー用の通常固定ページ値へ写す */
  it('maps title and body onto a normal published page draft', () => {
    const values = mapNotFoundDraftToPageForm('Gone', '<p>missing</p>');

    assert.equal(values.title, 'Gone');
    assert.equal(values.body, '<p>missing</p>');
    assert.equal(values.slug, PUBLIC_NOT_FOUND_PAGE_SLUG);
    assert.equal(values.pageType, 'normal');
    assert.equal(values.status, 'published');
    assert.equal(values.visibility, 'public');
    assert.equal(values.eyebrow, '');
    assert.deepEqual(values.formParts, []);
  });
});
