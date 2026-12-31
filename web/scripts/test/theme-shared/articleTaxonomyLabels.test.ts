import { visibleArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('theme-shared/articleTaxonomyLabels', () => {
  /** 両方空なら出さない */
  it('returns empty when both labels are blank', () => {
    assert.deepEqual(visibleArticleTaxonomyLabels('', ''), []);
  });

  /** 片方だけあればそれだけ出す */
  it('returns only the non-empty label', () => {
    assert.deepEqual(visibleArticleTaxonomyLabels('News', ''), ['News']);
    assert.deepEqual(visibleArticleTaxonomyLabels('', 'Release'), ['Release']);
  });

  /** 両方あればカテゴリ→タグの順 */
  it('returns category then tag when both are set', () => {
    assert.deepEqual(visibleArticleTaxonomyLabels('News', 'Release'), [
      'News',
      'Release',
    ]);
  });
});
