import { shouldPreviewNotFoundDraftAsPage } from '@/lib/themePreview/shouldPreviewNotFoundDraftAsPage';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('shouldPreviewNotFoundDraftAsPage', () => {
  /** 登録済みは常にフォーム内容をプレビューする */
  it('previews draft when registered', () => {
    assert.equal(shouldPreviewNotFoundDraftAsPage(true, '', ''), true);
    assert.equal(
      shouldPreviewNotFoundDraftAsPage(true, 'Saved', '<p>x</p>'),
      true,
    );
  });

  /** 未登録でも見出しや本文があれば保存前プレビューする */
  it('previews unsaved form content when unregistered', () => {
    assert.equal(
      shouldPreviewNotFoundDraftAsPage(false, 'Draft title', ''),
      true,
    );
    assert.equal(
      shouldPreviewNotFoundDraftAsPage(false, '', '<p>draft</p>'),
      true,
    );
  });

  /** 未登録かつ未入力は公開既定 404 相当 */
  it('uses default preview when unregistered and empty', () => {
    assert.equal(shouldPreviewNotFoundDraftAsPage(false, '', ''), false);
    assert.equal(shouldPreviewNotFoundDraftAsPage(false, '  ', ''), false);
    assert.equal(shouldPreviewNotFoundDraftAsPage(false, '', '<p></p>'), false);
  });
});
